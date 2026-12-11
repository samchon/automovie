import {
  AutoMovieEngineArkitChannels,
  AutoMovieEngineConstruction,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  AutoMovieArkitChannel,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMark,
  IAutoMovieMotionSample,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  AutoMovieRenderSceneMotion,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderDrawSubject,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";

import { AutoMovieHumanCaptureFigure } from "../capture/AutoMovieHumanCaptureFigure";
import { AutoMovieHumanCaptureSubject } from "../capture/AutoMovieHumanCaptureSubject";
import { AutoMovieHumanCaptureSubjects } from "../capture/AutoMovieHumanCaptureSubjects";
import { buildHumanCaptureContactMatrix } from "../capture/buildHumanCaptureContactMatrix";
import { HUMAN_CAPTURE_CLOSEUPS } from "../capture/HUMAN_CAPTURE_CLOSEUPS";
import { HUMAN_CAPTURE_EXPRESSION_VIEWS } from "../capture/HUMAN_CAPTURE_EXPRESSION_VIEWS";
import { HUMAN_CAPTURE_POSE_MATRIX } from "../capture/HUMAN_CAPTURE_POSE_MATRIX";
import { HUMAN_CAPTURE_TONGUE_POSES } from "../capture/HUMAN_CAPTURE_TONGUE_POSES";
import type { IHumanCaptureBodyFrame } from "../capture/IHumanCaptureBodyFrame";
import type { IHumanCaptureCloseupEntry } from "../capture/IHumanCaptureCloseupEntry";
import type { IHumanCaptureExpressionFrame } from "../capture/IHumanCaptureExpressionFrame";
import { listHumanCaptureBodyFrames } from "../capture/listHumanCaptureBodyFrames";
import { listHumanCaptureExpressionFrames } from "../capture/listHumanCaptureExpressionFrames";
import { poseFromCaptureMatrix } from "../capture/poseFromCaptureMatrix";
import { AutoMovieHumanF1 } from "../generation/AutoMovieHumanF1";
import { AutoMovieHumanPreparedSkin } from "../skeleton/AutoMovieHumanPreparedSkin";
import { AutoMovieHumanTonguePose } from "../skeleton/AutoMovieHumanTonguePose";

/*
 * The Human figure as the subjects a draw-only page offers: every person the
 * package defines, by name, in each pose it is drawn in, for
 * `automovie capture --module src/executable/subjects.ts` and the inspector.
 *
 * `f1` draws the static reference realization. `f1@pose-matrix`,
 * `f1@pose-matrix-lbs`, `f1@pose-matrix-nocorrective` and `f1@pose-closeups`
 * prepare one immutable skinned Human once and seek across the 16-pose ROM
 * matrix or 12 tight joint close-up cameras in milliseconds with zero geometry
 * regeneration or rebind. `f1@body-matrix` and `f1@body-closeups` seek the
 * same way across the frames of the whole-body comparison with MetaHuman
 * (#5118) that `listHumanCaptureBodyFrames` lists, one frame per second.
 * `f1@expression-matrix` seeks across the face's expression matrix (#5089)
 * that `listHumanCaptureExpressionFrames` lists: the neutral pose, each
 * undriven morph target alone and each expression preset, one frame per
 * second. `f1@tongue-matrix` seeks across the tongue's poses (#5090), the
 * rest and each tongue pose field at 1 and -1, with the jaw half open, from
 * the front and from above. `f1@contact-matrix` seeks across the poses of
 * the skin's self-contact (#5093) that `listHumanCaptureContactPoses` lists,
 * marking each pose's crossing triangles and reporting its region pairs.
 */
export function subjects(): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  return Object.fromEntries(
    AutoMovieHumanCaptureSubjects.list().map(
      (name: string): [string, IAutoMovieRenderDrawSubject] => [
        name,
        { create: async (): Promise<IAutoMovieRenderDrawScene> => build(name) },
      ],
    ),
  );
}

const RASTER: number = 960;

function buildPoseMatrix(
  person: string,
  pose: string,
): IAutoMovieRenderDrawScene {
  const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
  const declared: IAutoMovieHumanF1.IConstruction =
    AutoMovieHumanF1.constructionFrom(placed);
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieEngineConstruction.realize(
      { name: `${person}.body`, root: declared.root, fills: declared.fills },
      { chord: 0.001, sources: declared.sources },
    );
  const eyes: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.eyePieces(
    placed,
    real.chains,
    0.001,
  );
  const method: "linear" | "dual-quaternion" =
    pose === "pose-matrix-lbs" ? "linear" : "dual-quaternion";
  const correctives: boolean = pose !== "pose-matrix-nocorrective";
  if (declared.mouth === undefined)
    throw new Error(`${person} declares no mouth to prepare its skin with`);
  const prepared: IAutoMovieHumanPreparedSkin =
    AutoMovieHumanPreparedSkin.prepare(real.mesh, placed.frames, {
      revision: `${person}.${pose}`,
      method,
      correctives,
      eyePieces: eyes,
      mouthPieces: AutoMovieHumanF1.mouthPieces(declared),
      mouth: declared.mouth.mouth,
      faceLandmarks: AutoMovieHumanF1.faceLandmarks(declared),
    });
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(prepared.model);
  const instance: IAutoMovieRenderModelInstance = template.instantiate(
    prepared.jointAxes,
    prepared.restFrames,
  );

  const rootGroup: THREE.Group = new THREE.Group();
  rootGroup.name = person;
  rootGroup.rotation.y = -Math.PI / 2;
  rootGroup.add(instance.model.object);

  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  scene.add(new THREE.AmbientLight(0xffffff, 0.55));
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(
    0xffffff,
    1.65,
  );
  key.position.set(1.5, 3, 2.5);
  const rearFill: THREE.DirectionalLight = new THREE.DirectionalLight(
    0xffffff,
    1.25,
  );
  rearFill.position.set(-1.5, 2.5, -2.5);
  scene.add(key, key.target, rearFill, rearFill.target, rootGroup);

  rootGroup.updateMatrixWorld(true);
  const box: THREE.Box3 = new THREE.Box3().setFromObject(rootGroup);
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const size: number = box.getSize(new THREE.Vector3()).length();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    0.05,
    size * 10,
  );
  camera.position
    .copy(centre)
    .add(new THREE.Vector3(0.6, 0.1, 1).normalize().multiplyScalar(size * 1.8));
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);

  if (pose === "contact-matrix")
    return buildHumanCaptureContactMatrix({
      person,
      prepared,
      instance,
      root: rootGroup,
      scene,
      camera,
      raster: RASTER,
      dispose: (): void => {
        instance.dispose();
        template.dispose();
      },
    });

  if (pose === "body-matrix" || pose === "body-closeups") {
    const frames: IHumanCaptureBodyFrame[] = listHumanCaptureBodyFrames(
      prepared.skeleton,
      pose === "body-matrix" ? "matrix" : "closeups",
    );
    const framed: THREE.Vector3 = new THREE.Vector3();
    return {
      scene,
      camera,
      durationSeconds: frames.length,
      fps: 1,
      width: RASTER,
      height: RASTER,
      marks: (): readonly IAutoMovieMark[] => [],
      seek: async (seconds: number): Promise<void> => {
        const frame: IHumanCaptureBodyFrame =
          frames[
            Math.max(0, Math.min(frames.length - 1, Math.floor(seconds)))
          ]!;
        instance.applyPose({
          skeleton: prepared.skeleton.id,
          root: null,
          joints: frame.entry.joints.map((joint) => ({ ...joint })),
        });
        rootGroup.updateMatrixWorld(true);
        let distance: number = size * 1.8;
        framed.copy(centre);
        if (frame.region !== null) {
          instance.model.bones
            .get(frame.region.centre)
            ?.getWorldPosition(framed);
          distance = frame.region.distance;
        }
        const [dx, dy, dz] = frame.view.direction;
        camera.up.set(...frame.view.up);
        camera.position.set(
          framed.x + dx * distance,
          framed.y + dy * distance,
          framed.z + dz * distance,
        );
        camera.lookAt(framed);
        camera.updateMatrixWorld(true);
      },
      dispose: (): void => {
        instance.dispose();
        template.dispose();
      },
    };
  }

  if (pose === "expression-matrix") {
    const undriven: string[] = [
      ...new Set(
        prepared.model.parts.flatMap((part): string[] =>
          part.geometry.type === "mesh"
            ? (part.geometry.mesh.targets ?? [])
                .filter((target) => (target.driver ?? null) === null)
                .map((target) => target.name)
            : [],
        ),
      ),
    ];
    // Every ARKit channel, then the other undriven targets: a channel a joint
    // carries keeps its frame though its target became a driven corrective.
    const frames: IHumanCaptureExpressionFrame[] =
      listHumanCaptureExpressionFrames([
        ...AutoMovieEngineArkitChannels,
        ...undriven.filter(
          (name: string): boolean =>
            !AutoMovieEngineArkitChannels.has(name as AutoMovieArkitChannel),
        ),
      ]);
    const express = AutoMovieEngineKinematics.prepareResolveExpressionJoints(
      prepared.skeleton,
      prepared.model.expressionJoints ?? [],
    );
    const look = AutoMovieEngineKinematics.prepareResolveLookAt(
      prepared.model.lookAt,
    );
    const head: THREE.Vector3 = new THREE.Vector3();
    return {
      scene,
      camera,
      durationSeconds: frames.length,
      fps: 1,
      width: RASTER,
      height: RASTER,
      marks: (): readonly IAutoMovieMark[] => [],
      seek: async (seconds: number): Promise<void> => {
        const frame: IHumanCaptureExpressionFrame =
          frames[
            Math.max(0, Math.min(frames.length - 1, Math.floor(seconds)))
          ]!;
        const channel: AutoMovieArkitChannel | null =
          frame.target !== null &&
          AutoMovieEngineArkitChannels.has(frame.target as AutoMovieArkitChannel)
            ? (frame.target as AutoMovieArkitChannel)
            : null;
        // The frame as the render player resolves a sample: the joints its
        // channels move, then gaze; the helpers follow where it is placed.
        const sample: IAutoMovieMotionSample = look(
          express({
            pose: { skeleton: prepared.skeleton.id, root: null, joints: [] },
            expression:
              frame.preset === null && channel === null
                ? null
                : {
                    preset: frame.preset ?? "neutral",
                    intensity: 1,
                    blendshapes:
                      channel === null ? null : [{ channel, weight: 1 }],
                  },
          }),
        );
        instance.applyPose(sample.pose);
        AutoMovieRenderSceneMotion.applyExpression(
          instance.model,
          sample.expression,
        );
        // The resolved channels stay; every other undriven target is cleared
        // and a frame's own non-ARKit target set.
        const channels: Map<string, number> =
          AutoMovieEngineKinematics.expressionChannelWeights(sample.expression);
        instance.model.object.traverse((object: THREE.Object3D): void => {
          if (!(object instanceof THREE.Mesh)) return;
          const mesh: THREE.Mesh = object;
          if (
            mesh.morphTargetDictionary === undefined ||
            mesh.morphTargetInfluences === undefined
          )
            return;
          for (const name of undriven) {
            const index: number | undefined = mesh.morphTargetDictionary[name];
            if (index !== undefined)
              mesh.morphTargetInfluences[index] =
                channels.get(name) ??
                (channel === null && name === frame.target ? 1 : 0);
          }
        });
        rootGroup.updateMatrixWorld(true);
        instance.model.bones.get("head")?.getWorldPosition(head);
        const [dx, dy, dz] = frame.view.direction;
        camera.up.set(...frame.view.up);
        camera.position.set(
          head.x + dx * 0.5,
          head.y + dy * 0.5,
          head.z + dz * 0.5,
        );
        camera.lookAt(head);
        camera.updateMatrixWorld(true);
      },
      dispose: (): void => {
        instance.dispose();
        template.dispose();
      },
    };
  }

  if (pose === "tongue-matrix") {
    // Each tongue pose from the front and from above with the jaw half open,
    // resolved as the render player resolves a sample.
    const frames = HUMAN_CAPTURE_TONGUE_POSES.flatMap((entry) =>
      HUMAN_CAPTURE_EXPRESSION_VIEWS.filter(
        (view): boolean => view.name === "front" || view.name === "above",
      ).map((view) => ({ entry, view })),
    );
    const tongue = AutoMovieHumanTonguePose.prepare(prepared);
    const express = AutoMovieEngineKinematics.prepareResolveExpressionJoints(
      prepared.skeleton,
      prepared.model.expressionJoints ?? [],
    );
    const look = AutoMovieEngineKinematics.prepareResolveLookAt(
      prepared.model.lookAt,
    );
    const aim: THREE.Vector3 = new THREE.Vector3();
    return {
      scene,
      camera,
      durationSeconds: frames.length,
      fps: 1,
      width: RASTER,
      height: RASTER,
      marks: (): readonly IAutoMovieMark[] => [],
      seek: async (seconds: number): Promise<void> => {
        const { entry, view } =
          frames[
            Math.max(0, Math.min(frames.length - 1, Math.floor(seconds)))
          ]!;
        const sample: IAutoMovieMotionSample = look(
          express({
            pose: {
              skeleton: prepared.skeleton.id,
              root: null,
              joints: [],
              helpers: tongue(entry.tongue),
            },
            expression: {
              preset: "neutral",
              intensity: 1,
              blendshapes: [{ channel: "jawOpen", weight: 0.8 }],
            },
          }),
        );
        instance.applyPose(sample.pose);
        AutoMovieRenderSceneMotion.applyExpression(
          instance.model,
          sample.expression,
        );
        rootGroup.updateMatrixWorld(true);
        (
          instance.model.helpers?.get("tongueBlade") ??
          instance.model.bones.get("jaw")
        )?.getWorldPosition(aim);
        const [dx, dy, dz] = view.direction;
        camera.up.set(...view.up);
        camera.position.set(
          aim.x + dx * 0.22,
          aim.y + dy * 0.22,
          aim.z + dz * 0.22,
        );
        camera.lookAt(aim);
        camera.updateMatrixWorld(true);
      },
      dispose: (): void => {
        instance.dispose();
        template.dispose();
      },
    };
  }

  const isCloseups: boolean = pose === "pose-closeups";
  return {
    scene,
    camera,
    durationSeconds: isCloseups
      ? HUMAN_CAPTURE_CLOSEUPS.length
      : HUMAN_CAPTURE_POSE_MATRIX.length,
    fps: 1,
    width: RASTER,
    height: RASTER,
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      if (isCloseups) {
        const idx: number = Math.max(
          0,
          Math.min(HUMAN_CAPTURE_CLOSEUPS.length - 1, Math.round(seconds)),
        );
        const shot: IHumanCaptureCloseupEntry = HUMAN_CAPTURE_CLOSEUPS[idx]!;
        instance.applyPose(
          poseFromCaptureMatrix(prepared.skeleton.id, shot.poseIndex),
        );
        rootGroup.updateMatrixWorld(true);
        camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2]);
        camera.lookAt(shot.target[0], shot.target[1], shot.target[2]);
        camera.updateMatrixWorld(true);
        return;
      }
      instance.applyPose(poseFromCaptureMatrix(prepared.skeleton.id, seconds));
      rootGroup.updateMatrixWorld(true);
    },
    dispose: (): void => {
      instance.dispose();
      template.dispose();
    },
  };
}

function build(name: string): IAutoMovieRenderDrawScene {
  const resolved = AutoMovieHumanCaptureSubject.resolve({ name });
  if (resolved.pose !== "reference")
    return buildPoseMatrix(resolved.person, resolved.pose);

  const figure: AutoMovieHumanCaptureFigure.IOutput =
    AutoMovieHumanCaptureFigure.build({ name: name });
  const scene: THREE.Scene = new THREE.Scene();
  scene.background = new THREE.Color(0xeef1f5);
  scene.add(new THREE.AmbientLight(0xffffff, 0.6));
  const key: THREE.DirectionalLight = new THREE.DirectionalLight(0xffffff, 1.8);
  key.position.set(1.5, 3, 2.5);
  scene.add(key, key.target, figure.object);

  const box: THREE.Box3 = new THREE.Box3().setFromObject(figure.object);
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const size: number = box.getSize(new THREE.Vector3()).length();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    0.05,
    size * 10,
  );
  camera.position
    .copy(centre)
    .add(new THREE.Vector3(0.6, 0.1, 1).normalize().multiplyScalar(size * 1.8));
  camera.lookAt(centre);
  camera.updateMatrixWorld(true);
  return {
    scene,
    camera,
    durationSeconds: 1 / 30,
    fps: 30,
    width: RASTER,
    height: RASTER,
    marks: (): readonly IAutoMovieMark[] => figure.marks,
    seek: async (): Promise<void> => {},
    dispose: (): void => figure.dispose(),
  };
}
