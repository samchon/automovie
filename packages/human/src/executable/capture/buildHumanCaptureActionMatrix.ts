import { AutoMovieGeometryArkitChannels } from "@automovie/geometry";
import type {
  AutoMovieArkitChannel,
  IAutoMovieCaptureInstant,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import {
  AutoMovieRenderSceneMotion,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureActionFrame } from "./IHumanCaptureActionFrame";
import type { IHumanCaptureActionPlan } from "./IHumanCaptureActionPlan";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import { humanCaptureBodyDistance } from "./humanCaptureBodyDistance";
import { humanCaptureSphereDistance } from "./humanCaptureSphereDistance";
import { humanMouthFraming } from "./humanMouthFraming";
import { listHumanCaptureActionFrames } from "./listHumanCaptureActionFrames";
import { listHumanCaptureCombinedActions } from "./listHumanCaptureCombinedActions";
import { listHumanCaptureExpressionActions } from "./listHumanCaptureExpressionActions";
import { listHumanCaptureMouthActions } from "./listHumanCaptureMouthActions";
import { listHumanCaptureTongueActions } from "./listHumanCaptureTongueActions";
import { listHumanReportFrames } from "./listHumanReportFrames";
import { prepareHumanCaptureCamera } from "./prepareHumanCaptureCamera";
import { prepareHumanCaptureLimit } from "./prepareHumanCaptureLimit";
import { prepareHumanCaptureRegion } from "./prepareHumanCaptureRegion";
import { prepareHumanCaptureSamples } from "./prepareHumanCaptureSamples";
import { requireHumanCaptureJoint } from "./requireHumanCaptureJoint";
import type { IHumanCapturePhrase } from "./viseme/IHumanCapturePhrase";
import type { IHumanVisemeScene } from "./viseme/IHumanVisemeScene";
import { prepareHumanCapturePhrase } from "./viseme/prepareHumanCapturePhrase";

/**
 * Draw the oral, expression or combined protocol through the player bindings.
 *
 * Joint motion and gaze are resolved once per action. A camera change alone
 * leaves the pose untouched. Each seek names its action, scale and view.
 */
export function buildHumanCaptureActionMatrix(
  input: IHumanVisemeScene,
  kind: "tongue-matrix" | "mouth-matrix" | "combined-matrix" | "expression-matrix" | "blink-matrix" | "report",
  centre: THREE.Vector3,
  size: number,
  onPlaced?: () => void,
): IHumanCaptureActionScene {
  const { prepared, instance, root, scene, camera }: IHumanVisemeScene = input;
  let fps: number = 1;
  let actions: IHumanCaptureAction[];
  let mouth: IHumanCaptureFraming | undefined;
  const shapes: Map<string, Array<(weight: number) => void>> = new Map();
  let plan: IHumanCaptureActionPlan | undefined;
  if (kind === "report") {
    plan = listHumanReportFrames(prepared.skeleton);
    actions =
      plan.frames.map((frame: IHumanCaptureActionFrame) => frame.action);
  } else if (kind === "combined-matrix") {
    const phrase: IHumanCapturePhrase = prepareHumanCapturePhrase(input.person);
    fps = phrase.fps;
    actions = listHumanCaptureCombinedActions(prepared, phrase);
  } else if (kind === "tongue-matrix") {
    actions = listHumanCaptureTongueActions(prepared);
  } else if (kind === "blink-matrix") {
    actions = listHumanCaptureExpressionActions(prepared.skeleton.id, [], "blink");
  } else if (kind === "mouth-matrix") {
    actions = listHumanCaptureMouthActions(prepared);
    const limit: number = prepareHumanCaptureLimit(prepared.skeleton)(
      "jaw",
      "flexion",
      "max",
    );
    mouth = humanMouthFraming(input, limit);
  } else {
    const extra: Set<string> = new Set();
    for (const part of prepared.model.parts)
      if (part.geometry.type === "mesh")
        for (const target of part.geometry.mesh.targets ?? [])
          if ((target.driver ?? null) === null &&
              !AutoMovieGeometryArkitChannels.has(target.name as AutoMovieArkitChannel))
            extra.add(target.name);
    actions =
      listHumanCaptureExpressionActions(prepared.skeleton.id, [...extra]);
    for (const action of actions)
      if (action.target !== undefined) shapes.set(action.target, []);
    if (shapes.size !== 0)
      instance.model.object.traverse((object: THREE.Object3D): void => {
        if (!(object instanceof THREE.Mesh)) return;
        const mesh: THREE.Mesh = object;
        const weights: number[] | undefined = mesh.morphTargetInfluences;
        if (mesh.morphTargetDictionary === undefined || weights === undefined)
          return;
        for (const [name, write] of shapes) {
          const index: number | undefined = mesh.morphTargetDictionary[name];
          if (index !== undefined)
            write.push((weight: number): void => {
              weights[index] = weight;
            });
        }
      });
  }
  const { frames, sweep }: IHumanCaptureActionPlan = kind === "report"
    ? plan!
    : listHumanCaptureActionFrames(actions, kind === "blink-matrix" ? "expression-matrix" : kind);
  const samples: Map<IHumanCaptureAction, IAutoMovieMotionSample> = prepareHumanCaptureSamples(
    prepared,
    actions,
  );
  // The head controls stay inside the neutral body sphere. A raised hand
  // may leave it, so fit the same sphere as the whole-body comparison.
  const distance: number | undefined = kind === "tongue-matrix"
    ? undefined
    : sweep.length === 0
      ? humanCaptureSphereDistance(size / 2)
      : humanCaptureBodyDistance(
          prepared,
          sweep,
          root.worldToLocal(centre.clone()),
          size,
        );
  const aim: THREE.Vector3 = new THREE.Vector3();
  // The cervical pivot sits below and behind the ear midpoint. Bind
  // the portrait to the latter before the first pose moves the head.
  const portrait = input.bitragionMm === undefined
    ? undefined
    : requireHumanCaptureJoint(instance.model.bones, "head").worldToLocal(
        root.localToWorld(new THREE.Vector3().fromArray(input.bitragionMm).multiplyScalar(0.001)),
      );
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(
    camera,
  );
  let frameRegion: ReturnType<typeof prepareHumanCaptureRegion> | undefined;
  let placed: IHumanCaptureAction | undefined;
  return {
    frames,
    samples,
    scene, camera, fps,
    width: input.raster,
    height: input.raster,
    durationSeconds: frames.length / fps,
    instants: frames.map(
      (
        { action, focus, view }: IHumanCaptureActionFrame,
        index: number,
      ): IAutoMovieCaptureInstant => ({
        seconds: index / fps,
        label: `${action.name} | ${typeof focus === "string" ? focus : focus.name} | ${view.name}`,
      }),
    ),
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const index: number = Math.max(0, Math.min(frames.length - 1, Math.round(seconds * fps)));
      const { action, focus, view }: IHumanCaptureActionFrame = frames[index]!;
      if (placed !== action) {
        const sample: IAutoMovieMotionSample = samples.get(action)!;
        // A preset may own the same morph as an isolated shape. Release
        // the previous override before the player writes this expression.
        if (placed?.target !== undefined)
          for (const write of shapes.get(placed.target)!) write(0);
        placed = undefined;
        AutoMovieRenderSceneMotion.applyExpression(instance.model, sample.expression, action.visemes);
        if (action.target !== undefined)
          for (const write of shapes.get(action.target)!) write(1);
        instance.applyPose(sample.pose);
        root.updateMatrixWorld(true);
        onPlaced?.();
        placed = action;
      }
      let range: number;
      if (focus === "body") {
        aim.copy(centre);
        range = distance!;
      } else if (focus === "mouth") {
        aim.copy(mouth!.centre);
        range = mouth!.distance;
      } else if (focus === "tongue") {
        requireHumanCaptureJoint(instance.model.helpers, "tongueBlade").getWorldPosition(aim);
        range = 0.22;
      } else if (focus === "face") {
        const head = requireHumanCaptureJoint(instance.model.bones, "head");
        if (portrait === undefined) head.getWorldPosition(aim);
        else head.localToWorld(aim.copy(portrait));
        range = 0.5;
      } else {
        frameRegion ??= prepareHumanCaptureRegion();
        const framing: IHumanCaptureFraming = frameRegion(instance.model.bones, action, focus);
        aim.copy(framing.centre);
        range = framing.distance;
      }
      place(aim, range, view, typeof focus === "string" ? undefined : distance);
    },
    dispose: input.dispose,
  };
}
