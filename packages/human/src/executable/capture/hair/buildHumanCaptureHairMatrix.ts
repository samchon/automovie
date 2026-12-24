import type {
  IAutoMovieCaptureInstant,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import { AutoMovieRenderSceneMotion } from "@automovie/render";
import * as THREE from "three";

import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanCaptureFigure } from "../IHumanCaptureFigure";
import type { IHumanCaptureSamples } from "../IHumanCaptureSamples";
import { prepareHumanCaptureCamera } from "../prepareHumanCaptureCamera";
import { prepareHumanCaptureSamples } from "../prepareHumanCaptureSamples";
import { prepareHumanDrawSource } from "../prepareHumanDrawSource";
import { requireHumanCaptureJoint } from "../requireHumanCaptureJoint";
import type { IHumanAppearanceMount } from "./IHumanAppearanceMount";
import type { IHumanHairFrame } from "./IHumanHairFrame";
import { listHumanHairFrames } from "./listHumanHairFrames";
import { prepareHumanAppearanceMount } from "./prepareHumanAppearanceMount";

/** Compare one immutable prepared shape with its own private render template. */
export function buildHumanCaptureHairMatrix(
  input: IHumanCaptureFigure,
  readSource: ReturnType<typeof prepareHumanDrawSource> = prepareHumanDrawSource(),
): IHumanCaptureActionScene {
  const { prepared, instance, root, scene, camera }: IHumanCaptureFigure = input;
  const head: THREE.Object3D = requireHumanCaptureJoint(
    instance.model.bones,
    "head",
  );
  // A fixed eye-height aim retains the crown and does not follow a blink.
  const aim: THREE.Vector3 = head.getWorldPosition(new THREE.Vector3());
  const eye: THREE.Vector3 = new THREE.Vector3();
  aim.y = (
    requireHumanCaptureJoint(instance.model.bones, "leftEye").getWorldPosition(eye).y +
    requireHumanCaptureJoint(instance.model.bones, "rightEye").getWorldPosition(eye).y
  ) / 2;
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(
    camera,
  );
  const frames: IHumanHairFrame[] = listHumanHairFrames(prepared.skeleton.id);
  const { samples, weights }: IHumanCaptureSamples = prepareHumanCaptureSamples(
    prepared,
    [
      ...new Set(frames.map((frame: IHumanHairFrame): IHumanCaptureAction => frame.action)),
    ],
  );
  const appearance: IHumanAppearanceMount = prepareHumanAppearanceMount(
    prepared,
    instance,
    readSource,
  );
  const fps: number = 10;
  let placed: IHumanCaptureAction | undefined;
  let reference: THREE.Mesh<THREE.SphereGeometry, THREE.MeshLambertMaterial> | undefined;
  let applied: [IHumanHairFrame["appearance"], number | null] | undefined;
  return {
    scene, camera, frames, samples, fps,
    width: input.raster, height: input.raster,
    durationSeconds: frames.length / fps,
    instants: frames.map((
      frame: IHumanHairFrame,
      index: number,
    ): IAutoMovieCaptureInstant => ({
      seconds: index / fps,
      label: [frame.name, frame.action.name, frame.view.name, frame.distance].join(" | "),
    })),
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const index: number = Math.max(0, Math.min(frames.length - 1, Math.round(seconds * fps)));
      const { appearance: choice, action, view, distance, grayCard, thinned }: IHumanHairFrame = frames[index]!;
      const detail: number | null = thinned ? distance : null;
      // A sphere supplies the front normal at its centre and the full
      // range of visible incidence angles under the same exposure.
      if (grayCard && reference === undefined) {
        reference = new THREE.Mesh(
          new THREE.SphereGeometry(0.1, 96, 64),
          new THREE.MeshLambertMaterial({ color: new THREE.Color(0.18, 0.18, 0.18) }),
        );
        reference.position.copy(aim);
        scene.add(reference);
      }
      root.visible = !grayCard;
      if (reference !== undefined) reference.visible = !!grayCard;
      const restyled: boolean = applied === undefined || applied[0] !== choice || applied[1] !== detail;
      if (restyled) {
        const start: number = performance.now();
        appearance.apply(choice, detail);
        applied = [choice, detail];
        console.info("human.appearance.stage " + JSON.stringify({
          frame: index, detail,
          hair: choice?.hair === undefined ? null : [choice.hair.style, choice.hair.length, choice.hair.color],
          ...appearance.profile.hair,
          brow: appearance.profile.brow,
          milliseconds: performance.now() - start,
        }));
      }
      const moved: boolean = placed !== action;
      if (moved) {
        const sample: IAutoMovieMotionSample = samples.get(action)!;
        AutoMovieRenderSceneMotion.applyWeights(instance.model.object, weights.get(action)!);
        instance.applyPose(sample.pose);
        root.updateMatrixWorld(true);
        placed = action;
      }
      if (restyled || moved) appearance.update();
      place(aim, distance, view);
    },
    dispose: (): void => {
      reference?.removeFromParent();
      reference?.geometry.dispose();
      reference?.material.dispose();
      try {
        appearance.dispose();
      } finally {
        input.dispose();
      }
    },
  };
}
