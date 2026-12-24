import type {
  AutoMovieViseme,
  IAutoMovieBone,
  IAutoMovieCaptureInstant,
  IAutoMovieInspectionDiagnostics,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import {
  AutoMovieRenderSceneMotion,
  type IAutoMovieRenderDrawScene,
} from "@automovie/render";

import { HUMAN_CAPTURE_BODY_VIEWS } from "./HUMAN_CAPTURE_BODY_VIEWS";
import { HUMAN_CAPTURE_EXPRESSION_VIEWS } from "./HUMAN_CAPTURE_EXPRESSION_VIEWS";
import type { IHumanCaptureAction } from "./IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "./IHumanCaptureActionScene";
import type { IHumanCaptureBodyView } from "./IHumanCaptureBodyView";
import type { IHumanCaptureFraming } from "./IHumanCaptureFraming";
import type { IHumanCaptureSamples } from "./IHumanCaptureSamples";
import { humanMouthFraming } from "./humanMouthFraming";
import { prepareHumanCaptureSamples } from "./prepareHumanCaptureSamples";
import { HUMAN_CAPTURE_VISEMES } from "./viseme/HUMAN_CAPTURE_VISEMES";
import type { IHumanVisemeFrame } from "./viseme/IHumanVisemeFrame";
import type { IHumanVisemeScene } from "./viseme/IHumanVisemeScene";
import { expressHumanCaptureSounds } from "./viseme/expressHumanCaptureSounds";
import { prepareHumanCapturePhrase } from "./viseme/prepareHumanCapturePhrase";
import { prepareHumanVisemeInspection } from "./viseme/prepareHumanVisemeInspection";

/**
 * Draw each viseme at full weight, then a phrase.
 *
 * Each isolated pose has front, three-quarter, side and low views. The
 * next two seconds show the spoken phrase from the front at 24 fps.
 * Four more views show the jaw at its anatomical opening limit.
 * A body framing adds the phrase from the other three oral cameras and
 * all ten full-body views of every action after the original sequence.
 * The front still of each pose records the posed tongue and lip distances.
 * Callers comparing other oral actions can append them in the same cameras
 * so one player owns all placements, including reverse seeks to silence.
 */
export function buildHumanCaptureVisemeMatrix(
  input: IHumanVisemeScene,
  body?: IHumanCaptureFraming,
  additional: readonly IHumanCaptureAction[] = [],
): IHumanCaptureActionScene {
  const { person, prepared, instance, root, scene, camera }: IHumanVisemeScene = input;
  const views: IHumanCaptureBodyView[] = [
    ...HUMAN_CAPTURE_BODY_VIEWS.filter((view: IHumanCaptureBodyView): boolean => view.name === "front" || view.name === "front-right"),
    ...HUMAN_CAPTURE_EXPRESSION_VIEWS.filter((
      view: IHumanCaptureBodyView,
    ): boolean => view.name === "right" || view.name === "below"),
  ];
  const phrase: ReturnType<typeof prepareHumanCapturePhrase> = prepareHumanCapturePhrase();
  const limit: number = prepared.skeleton.bones.find(
    (bone: IAutoMovieBone): boolean => bone.bone === "jaw",
  )!.constraint!.flexion!.max;
  const framing: IHumanCaptureFraming = humanMouthFraming(input, limit);
  const neutral: IAutoMovieMotionSample = {
    pose: { skeleton: prepared.skeleton.id, root: null, joints: [] },
    expression: null,
  };
  const actions: IHumanCaptureAction[] = [];
  const frames: IHumanVisemeFrame[] = [];
  for (const viseme of HUMAN_CAPTURE_VISEMES) {
    const action: IHumanCaptureAction = {
      name: viseme,
      sample: { ...neutral, expression: expressHumanCaptureSounds({ [viseme]: 1 }) },
    };
    actions.push(action);
    for (const view of views)
      frames.push({
        action, view, framing, label: `${viseme} ${view.name}`,
        ...(view.name === "front" ? { inspect: viseme } : {}),
      });
  }
  const line: IHumanCaptureAction[] = [];
  for (let frame: number = 0; frame < phrase.frames; ++frame) {
    const action: IHumanCaptureAction = {
      name: `phrase ${frame}`,
      sample: { ...neutral, expression: phrase.at(frame) },
    };
    line.push(action);
    frames.push({ action, view: views[0]!, framing, label: action.name });
  }
  const opening: IHumanCaptureAction = {
    name: "maximum opening",
    sample: {
      pose: {
        ...neutral.pose,
        joints: [{ bone: "jaw", flexion: limit, abduction: 0, twist: 0 }],
      },
      expression: null,
    },
  };
  actions.push(...line, opening);
  for (const view of views)
    frames.push({ action: opening, view, framing, label: `${opening.name} ${view.name}` });
  for (const action of additional) {
    actions.push(action);
    for (const view of views)
      frames.push({ action, view, framing, label: `${action.name} | mouth | ${view.name}` });
  }
  if (body !== undefined) {
    for (const view of views.slice(1))
      for (const action of line)
        frames.push({ action, view, framing, label: `${action.name} | mouth | ${view.name}` });
    for (const view of HUMAN_CAPTURE_BODY_VIEWS)
      for (const action of actions)
        frames.push({ action, view, framing: body, label: `body | ${action.name} | ${view.name}` });
  }
  const { samples, weights }: IHumanCaptureSamples =
    prepareHumanCaptureSamples(prepared, actions);
  let inspection: ReturnType<typeof prepareHumanVisemeInspection> | undefined;
  let shown: number = 0;
  let placed: IHumanCaptureAction | undefined;
  return {
    frames,
    samples,
    scene,
    camera,
    durationSeconds: frames.length / phrase.fps,
    fps: phrase.fps,
    width: input.raster,
    height: input.raster,
    instants: frames.map(
      ({ label }: IHumanVisemeFrame, frame: number): IAutoMovieCaptureInstant => ({
        seconds: frame / phrase.fps,
        label,
      }),
    ),
    marks: (): readonly IAutoMovieMark[] => [],
    inspectPlaced: (
      sample: IAutoMovieRenderDrawScene.IPlacedSample,
    ): IAutoMovieInspectionDiagnostics => {
      const viseme: AutoMovieViseme | undefined = frames[shown]!.inspect;
      let findings: IAutoMovieInspectionDiagnostics.IFinding[] = [];
      if (viseme !== undefined) {
        inspection ??= prepareHumanVisemeInspection(prepared);
        findings = inspection.measure(viseme);
      }
      return {
        scope: `${person}@viseme-matrix`,
        time: sample.time,
        findings,
        coverage: findings.map(
          (
            { check, key }: IAutoMovieInspectionDiagnostics.IFinding,
          ): IAutoMovieInspectionDiagnostics.ICoverage => ({
            check,
            key,
            required: true,
            success: true,
          }),
        ),
      };
    },
    seek: async (seconds: number): Promise<void> => {
      shown = Math.max(0, Math.min(frames.length - 1, Math.round(seconds * phrase.fps)));
      const { action, view, framing: { centre, distance } }: IHumanVisemeFrame = frames[shown]!;
      if (placed !== action) {
        const sample: IAutoMovieMotionSample = samples.get(action)!;
        AutoMovieRenderSceneMotion.applyWeights(instance.model.object, weights.get(action)!);
        instance.applyPose(sample.pose);
        root.updateMatrixWorld(true);
        placed = action;
      }
      const [x, y, z]: IHumanCaptureBodyView["direction"] = view.direction;
      camera.up.set(...view.up);
      camera.position.set(
        centre.x + distance * x,
        centre.y + distance * y,
        centre.z + distance * z,
      );
      camera.lookAt(centre);
      camera.updateMatrixWorld(true);
    },
    dispose: (): void => {
      inspection?.dispose();
      input.dispose();
    },
  };
}
