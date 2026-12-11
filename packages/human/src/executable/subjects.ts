import {
  AutoMovieEngineConstruction,
  AutoMovieEngineKinematics,
} from "@automovie/engine";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieExpression,
  IAutoMovieHumanF1,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMark,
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
import { HUMAN_CAPTURE_CLOSEUPS } from "../capture/HUMAN_CAPTURE_CLOSEUPS";
import { HUMAN_CAPTURE_POSE_MATRIX } from "../capture/HUMAN_CAPTURE_POSE_MATRIX";
import type { IHumanCaptureBodyFrame } from "../capture/IHumanCaptureBodyFrame";
import type { IHumanCaptureCloseupEntry } from "../capture/IHumanCaptureCloseupEntry";
import type { IHumanCaptureExpressionFrame } from "../capture/IHumanCaptureExpressionFrame";
import { listHumanCaptureBodyFrames } from "../capture/listHumanCaptureBodyFrames";
import { listHumanCaptureExpressionFrames } from "../capture/listHumanCaptureExpressionFrames";
import { poseFromCaptureMatrix } from "../capture/poseFromCaptureMatrix";
import { AutoMovieHumanF1 } from "../generation/AutoMovieHumanF1";
import { AutoMovieHumanPreparedSkin } from "../skeleton/AutoMovieHumanPreparedSkin";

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
 * second.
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
    const targets: string[] = [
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
    const frames: IHumanCaptureExpressionFrame[] =
      listHumanCaptureExpressionFrames(targets);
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
        instance.applyPose({
          skeleton: prepared.skeleton.id,
          root: null,
          joints: [],
        });
        const expression: IAutoMovieExpression | null =
          frame.preset === null
            ? null
            : { preset: frame.preset, intensity: 1, blendshapes: null };
        AutoMovieRenderSceneMotion.applyExpression(instance.model, expression);
        // The preset's channels stay; every other undriven target is cleared
        // and the frame's own one set.
        const channels: Map<string, number> =
          AutoMovieEngineKinematics.expressionChannelWeights(expression);
        instance.model.object.traverse((object: THREE.Object3D): void => {
          if (!(object instanceof THREE.Mesh)) return;
          const mesh: THREE.Mesh = object;
          if (
            mesh.morphTargetDictionary === undefined ||
            mesh.morphTargetInfluences === undefined
          )
            return;
          for (const name of targets) {
            const index: number | undefined = mesh.morphTargetDictionary[name];
            if (index !== undefined)
              mesh.morphTargetInfluences[index] =
                name === frame.target ? 1 : (channels.get(name) ?? 0);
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
