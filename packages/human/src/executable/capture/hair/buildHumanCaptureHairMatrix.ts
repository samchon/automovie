import type {
  IAutoMovieCaptureInstant,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import { AutoMovieRenderSceneMotion } from "@automovie/render";
import * as THREE from "three";

import type { IHumanBrowProfile } from "../../../internal/brow-appearance/IHumanBrowProfile";
import { prepareHumanBrowAppearance } from "../../../internal/brow-appearance/prepareHumanBrowAppearance";
import type { IHumanCaptureAction } from "../IHumanCaptureAction";
import type { IHumanCaptureActionScene } from "../IHumanCaptureActionScene";
import type { IHumanBrowPainter } from "../hair-material/IHumanBrowPainter";
import { prepareHumanBrowPaint } from "../hair-material/prepareHumanBrowPaint";
import { prepareHumanCaptureCamera } from "../prepareHumanCaptureCamera";
import { prepareHumanCaptureSamples } from "../prepareHumanCaptureSamples";
import { requireHumanCaptureJoint } from "../requireHumanCaptureJoint";
import type { IHumanVisemeScene } from "../viseme/IHumanVisemeScene";
import type { IHumanHairFrame } from "./IHumanHairFrame";
import { listHumanHairFrames } from "./listHumanHairFrames";
import { prepareHumanHairMount } from "./prepareHumanHairMount";

/** Compare one immutable prepared shape with its own private render template. */
export function buildHumanCaptureHairMatrix(input: IHumanVisemeScene): IHumanCaptureActionScene {
  const { prepared, instance, root, scene, camera }: IHumanVisemeScene = input;
  const head: THREE.Object3D = requireHumanCaptureJoint(instance.model.bones, "head");
  // A fixed eye-height aim retains the crown and does not follow a blink.
  const aim: THREE.Vector3 = head.getWorldPosition(new THREE.Vector3());
  const eye: THREE.Vector3 = new THREE.Vector3();
  aim.y = (
    requireHumanCaptureJoint(instance.model.bones, "leftEye").getWorldPosition(eye).y +
    requireHumanCaptureJoint(instance.model.bones, "rightEye").getWorldPosition(eye).y
  ) / 2;
  const place: ReturnType<typeof prepareHumanCaptureCamera> = prepareHumanCaptureCamera(camera);
  const frames: IHumanHairFrame[] = listHumanHairFrames(prepared.skeleton.id);
  const samples: Map<IHumanCaptureAction, IAutoMovieMotionSample> = prepareHumanCaptureSamples(
    prepared, [...new Set(frames.map((frame: IHumanHairFrame): IHumanCaptureAction => frame.action))],
  );
  const mount: ReturnType<typeof prepareHumanHairMount> = prepareHumanHairMount(prepared, root, head);
  const profile: IHumanBrowProfile = { margins: 0, ridges: 0, fields: 0, masks: 0 };
  const bind: ReturnType<typeof prepareHumanBrowAppearance> = prepareHumanBrowAppearance(prepared, profile);
  const painter: IHumanBrowPainter = prepareHumanBrowPaint(instance, prepared);
  const fps: number = 10;
  let placed: IHumanCaptureAction | undefined;
  let reference: THREE.Mesh<THREE.SphereGeometry, THREE.MeshLambertMaterial> | undefined;
  let painted: NonNullable<IHumanHairFrame["appearance"]>["browPair"] | undefined;
  return {
    scene, camera, frames, samples, fps,
    width: input.raster, height: input.raster,
    durationSeconds: frames.length / fps,
    instants: frames.map((frame: IHumanHairFrame, index: number): IAutoMovieCaptureInstant => ({
      seconds: index / fps,
      label: [frame.name, frame.representation, frame.action.name, frame.view.name, frame.distance].join(" | "),
    })),
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const index: number = Math.max(0, Math.min(frames.length - 1, Math.round(seconds * fps)));
      const { appearance, representation, action, view, distance, grayCard }: IHumanHairFrame = frames[index]!;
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
      mount.apply(appearance?.hair, representation);
      if (painted !== appearance?.browPair) {
        painter.apply(bind(appearance?.browPair));
        painted = appearance?.browPair;
        console.info("human.brow.stage " + JSON.stringify(profile));
      }
      if (placed !== action) {
        const sample: IAutoMovieMotionSample = samples.get(action)!;
        AutoMovieRenderSceneMotion.applyExpression(instance.model, sample.expression);
        instance.applyPose(sample.pose);
        root.updateMatrixWorld(true);
        placed = action;
      }
      place(aim, distance, view);
    },
    dispose: (): void => {
      reference?.removeFromParent();
      reference?.geometry.dispose();
      reference?.material.dispose();
      try {
        painter.dispose();
      } finally {
        try {
          mount.dispose();
        } finally {
          input.dispose();
        }
      }
    },
  };
}
