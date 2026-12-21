import type {
  AutoMovieVector3Tuple,
  IAutoMovieCaptureInstant,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanParameters,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieMark,
  IAutoMovieMesh,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
  type AutoMovieRenderTextureResolver,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";
import * as THREE from "three";

import type { IHumanContactSource } from "../internal/self-contact/IHumanContactSource";
import type { IHumanTexturedSkin } from "../internal/skin-appearance/IHumanTexturedSkin";
import { readPreparedMeshBuffers } from "../internal/skin-rig/archive/readPreparedMeshBuffers";
import { HUMAN_CAPTURE_CLOSEUPS } from "./capture/HUMAN_CAPTURE_CLOSEUPS";
import { HUMAN_CAPTURE_POSE_MATRIX } from "./capture/HUMAN_CAPTURE_POSE_MATRIX";
import { HUMAN_CAPTURE_RASTER as RASTER } from "./capture/HUMAN_CAPTURE_RASTER";
import type { IHumanCaptureCloseupEntry } from "./capture/IHumanCaptureCloseupEntry";
import type { IHumanCapturePieceReport } from "./capture/IHumanCapturePieceReport";
import { buildHumanCaptureActionMatrix } from "./capture/buildHumanCaptureActionMatrix";
import { buildHumanCaptureBodyMatrix } from "./capture/buildHumanCaptureBodyMatrix";
import { buildHumanCaptureContactMatrix } from "./capture/buildHumanCaptureContactMatrix";
import { buildHumanCaptureVisemeMatrix } from "./capture/buildHumanCaptureVisemeMatrix";
import { buildHumanCaptureLashMatrix } from "./capture/eyelashes/buildHumanCaptureLashMatrix";
import { prepareHumanLashMount } from "./capture/eyelashes/prepareHumanLashMount";
import { buildHumanCaptureHairMatrix } from "./capture/hair/buildHumanCaptureHairMatrix";
import { prepareHumanAppearanceMount } from "./capture/hair/prepareHumanAppearanceMount";
import { humanCaptureSphereDistance } from "./capture/humanCaptureSphereDistance";
import { poseFromCaptureMatrix } from "./capture/poseFromCaptureMatrix";
import { prepareHumanDrawSource } from "./capture/prepareHumanDrawSource";
import { prepareHumanSkinPaint } from "./capture/skin-appearance/prepareHumanSkinPaint";
import { buildHumanDressedMatrix } from "./capture/underwear/buildHumanDressedMatrix";
import { buildHumanUnderwearMatrix } from "./capture/underwear/buildHumanUnderwearMatrix";
import { prepareHumanUnderwearMount } from "./capture/underwear/prepareHumanUnderwearMount";

/** Draw a prepared publication through the capture subject's actual framing and rig. */
export function buildPreparedPoseMatrix(
  person: string,
  pose: string,
  prepared: IAutoMovieHumanPreparedSkin,
  phase: (name: string) => void,
  construction?: {
    readonly source?: IHumanContactSource;
    readonly bitragionMm?: AutoMovieVector3Tuple;
  },
  author?: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation">,
  appearance?: {
    readonly textured: IHumanTexturedSkin;
    readonly resolve: AutoMovieRenderTextureResolver;
  },
): IAutoMovieRenderDrawScene {
  // The skin carries the construction's provenance, so a cache hit reports
  // the same geometry diagnostics a cold preparation would.
  reportSkinGeometry(prepared);
  const mouth: IAutoMovieHumanOralAnatomy = prepared.mouth;
  phase("render");
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(
      appearance?.textured.model ?? prepared.model,
      appearance?.resolve,
    );
  phase("instance");
  let instance: IAutoMovieRenderModelInstance;
  try {
    instance = template.instantiate(prepared.jointAxes, prepared.restFrames);
  } catch (error) {
    template.dispose();
    throw error;
  }
  function dispose(): void {
    instance.dispose();
    template.dispose();
  }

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
  phase("bounds");
  const box: THREE.Box3 = new THREE.Box3().setFromObject(rootGroup);
  const centre: THREE.Vector3 = box.getCenter(new THREE.Vector3());
  const size: number = box.getSize(new THREE.Vector3()).length();
  const camera: THREE.PerspectiveCamera = new THREE.PerspectiveCamera(
    35,
    1,
    0.05,
    size * 10,
  );

  phase("matrix");
  if (
    pose === "hair-matrix" ||
    pose === "lash-matrix" ||
    pose === "underwear" ||
    pose === "report-dressed" ||
    pose === "dressed" ||
    pose === "body-matrix" ||
    pose === "abduction" ||
    pose === "arm-closeups" ||
    pose === "leg-closeups" ||
    pose === "hip-flexion" ||
    pose === "body-closeups" ||
    pose === "contact-matrix" ||
    pose === "contact-matrix-before" ||
    pose === "tongue-matrix" ||
    pose === "expression-matrix" ||
    pose === "blink-matrix" ||
    pose === "report" ||
    pose === "mouth-matrix" ||
    pose === "combined-matrix" ||
    pose === "viseme-matrix"
  ) {
    const input: Omit<
      Parameters<typeof buildHumanCaptureContactMatrix>[0],
      "centre" | "neutralDistance"
    > = {
      person,
      prepared,
      instance,
      root: rootGroup,
      scene,
      camera,
      raster: RASTER,
      dispose,
    };
    try {
      if (pose === "underwear" || pose === "report-dressed")
        return buildHumanUnderwearMatrix(input, centre, size, prepareHumanUnderwearMount, pose);
      if (pose === "dressed")
        return buildHumanDressedMatrix(input, centre, size, {
          ...(appearance === undefined ? {} : { textured: appearance.textured }),
          paint: prepareHumanSkinPaint,
          appearance: prepareHumanAppearanceMount,
          lashes: prepareHumanLashMount,
          garment: prepareHumanUnderwearMount,
        }, author);
      if (pose === "hair-matrix")
        return buildHumanCaptureHairMatrix(
          { ...input, mouth },
          prepareHumanDrawSource(appearance?.textured.sources),
        );
      if (pose === "lash-matrix")
        return buildHumanCaptureLashMatrix(
          { ...input, mouth },
          prepareHumanDrawSource(appearance?.textured.sources),
        );
      if (pose === "abduction" || pose === "hip-flexion" || pose === "arm-closeups" || pose === "leg-closeups")
        return buildHumanCaptureBodyMatrix(input, pose, centre, size);
      if (pose === "body-matrix" || pose === "body-closeups")
        return buildHumanCaptureBodyMatrix(
          input, pose === "body-matrix" ? "matrix" : "closeups", centre, size,
        );
      if (
        pose === "report" ||
        pose === "tongue-matrix" ||
        pose === "expression-matrix" ||
        pose === "blink-matrix" ||
        pose === "mouth-matrix" ||
        pose === "combined-matrix"
      )
        return buildHumanCaptureActionMatrix(
          { ...input, mouth, bitragionMm: construction?.bitragionMm }, pose, centre, size,
        );
      const neutralDistance: number = humanCaptureSphereDistance(size / 2);
      return pose === "viseme-matrix"
        ? buildHumanCaptureVisemeMatrix(
            { ...input, mouth },
            { centre, distance: neutralDistance },
          )
        : buildHumanCaptureContactMatrix({
            ...input,
            centre,
            neutralDistance,
            source: construction?.source,
          });
    } catch (error) {
      dispose();
      throw error;
    }
  }

  const isCloseups: boolean = pose === "pose-closeups";
  if (!isCloseups) {
    camera.position
      .set(0.6, 0.1, 1)
      .normalize()
      .multiplyScalar(humanCaptureSphereDistance(size / 2))
      .add(centre);
    camera.lookAt(centre);
    camera.updateMatrixWorld(true);
  }
  const selection: typeof HUMAN_CAPTURE_CLOSEUPS | typeof HUMAN_CAPTURE_POSE_MATRIX =
    isCloseups ? HUMAN_CAPTURE_CLOSEUPS : HUMAN_CAPTURE_POSE_MATRIX;
  let placed: number = -1;
  return {
    scene,
    camera,
    durationSeconds: selection.length,
    instants: selection.map(
      (
        { name }: (typeof selection)[number],
        seconds: number,
      ): IAutoMovieCaptureInstant => ({ label: name, seconds }),
    ),
    fps: 1,
    width: RASTER,
    height: RASTER,
    marks: (): readonly IAutoMovieMark[] => [],
    seek: async (seconds: number): Promise<void> => {
      const index: number = Math.max(0, Math.min(selection.length - 1, Math.round(seconds)));
      const shot: IHumanCaptureCloseupEntry | undefined =
        isCloseups ? HUMAN_CAPTURE_CLOSEUPS[index]! : undefined;
      const poseIndex: number = shot?.poseIndex ?? index;
      if (placed !== poseIndex) {
        instance.applyPose(poseFromCaptureMatrix(prepared.skeleton.id, poseIndex));
        rootGroup.updateMatrixWorld(true);
        placed = poseIndex;
      }
      if (shot !== undefined) {
        camera.position.set(shot.eye[0], shot.eye[1], shot.eye[2]);
        camera.lookAt(shot.target[0], shot.target[1], shot.target[2]);
        camera.updateMatrixWorld(true);
      }
    },
    dispose,
  };
}

/**
 * Report the construction the resolved skin came from: the realization's
 * geometry diagnostics and each declared piece's admission. A failed source
 * can leave a drawable host without the missing anatomy, and a cache hit
 * must report the same omissions as a cold preparation.
 */
function reportSkinGeometry(prepared: IAutoMovieHumanPreparedSkin): void {
  console.info("human.skin.stage " + JSON.stringify({
    phase: "geometry",
    diagnostics: prepared.constructionDiagnostics,
    pieces: [
      ...prepared.eyeMeshes.map(
        (eye): IHumanCapturePieceReport => pieceReport(prepared, eye.name, eye.mesh),
      ),
      ...prepared.mouthMeshes.map(
        (part): IHumanCapturePieceReport => pieceReport(prepared, part.name, part.mesh),
      ),
    ],
  }));
}

/** One piece's report line: name, triangle count and admission diagnostics. */
function pieceReport(
  prepared: IAutoMovieHumanPreparedSkin,
  name: string,
  mesh: IAutoMovieMesh,
): IHumanCapturePieceReport {
  // Preparation always indexes the declared pieces; read private typed
  // buffers first so warm cache loads never box triangle indices here.
  const indices: ArrayLike<number> | null =
    readPreparedMeshBuffers(mesh)?.indices ?? mesh.indices;
  return {
    name,
    triangles: indices!.length / 3,
    diagnostics: prepared.pieceDiagnostics[name] ?? [],
  };
}
