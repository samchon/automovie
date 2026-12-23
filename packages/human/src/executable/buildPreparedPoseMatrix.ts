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
  AutoMovieRenderStyle,
  type AutoMovieRenderTextureResolver,
  type IAutoMovieRenderDrawScene,
  type IAutoMovieRenderModelInstance,
  type IAutoMovieRenderPreparedModel,
} from "@automovie/render";

import type { IHumanTexturedSkin } from "../internal/skin-appearance/IHumanTexturedSkin";
import { readPreparedMeshBuffers } from "../internal/skin-rig/archive/readPreparedMeshBuffers";
import type { IHumanMatrixStage } from "./IHumanMatrixStage";
import { HUMAN_CAPTURE_CARTOON } from "./capture/HUMAN_CAPTURE_CARTOON";
import { HUMAN_CAPTURE_CLOSEUPS } from "./capture/HUMAN_CAPTURE_CLOSEUPS";
import { HUMAN_CAPTURE_POSE_MATRIX } from "./capture/HUMAN_CAPTURE_POSE_MATRIX";
import { HUMAN_CAPTURE_RASTER as RASTER } from "./capture/HUMAN_CAPTURE_RASTER";
import type { IHumanCaptureCloseupEntry } from "./capture/IHumanCaptureCloseupEntry";
import type { IHumanCaptureFinish } from "./capture/IHumanCaptureFinish";
import type { IHumanCapturePieceReport } from "./capture/IHumanCapturePieceReport";
import { buildHumanCaptureActionMatrix } from "./capture/buildHumanCaptureActionMatrix";
import { buildHumanCaptureBodyMatrix } from "./capture/buildHumanCaptureBodyMatrix";
import { buildHumanCaptureContactMatrix } from "./capture/buildHumanCaptureContactMatrix";
import { buildHumanCaptureVisemeMatrix } from "./capture/buildHumanCaptureVisemeMatrix";
import { describeHumanCartoon } from "./capture/describeHumanCartoon";
import { buildHumanCaptureLashMatrix } from "./capture/eyelashes/buildHumanCaptureLashMatrix";
import { prepareHumanLashMount } from "./capture/eyelashes/prepareHumanLashMount";
import { buildHumanCaptureHairMatrix } from "./capture/hair/buildHumanCaptureHairMatrix";
import { prepareHumanAppearanceMount } from "./capture/hair/prepareHumanAppearanceMount";
import { humanCaptureSphereDistance } from "./capture/humanCaptureSphereDistance";
import { mountHumanCaptureFinish } from "./capture/mountHumanCaptureFinish";
import { buildHumanOutfitMatrix } from "./capture/outfit/buildHumanOutfitMatrix";
import { poseFromCaptureMatrix } from "./capture/poseFromCaptureMatrix";
import { prepareHumanDrawSource } from "./capture/prepareHumanDrawSource";
import { prepareHumanSkinPaint } from "./capture/skin-appearance/prepareHumanSkinPaint";
import { buildHumanDressedMatrix } from "./capture/underwear/buildHumanDressedMatrix";
import { buildHumanUnderwearMatrix } from "./capture/underwear/buildHumanUnderwearMatrix";
import { prepareHumanUnderwearMount } from "./capture/underwear/prepareHumanUnderwearMount";
import { createHumanMatrixStage } from "./createHumanMatrixStage";

/** Draw a prepared publication through the capture subject's actual framing and rig. */
export function buildPreparedPoseMatrix(
  person: string,
  pose: string,
  prepared: IAutoMovieHumanPreparedSkin,
  phase: (name: string) => void,
  construction?: {
    readonly bitragionMm?: AutoMovieVector3Tuple;
  },
  author?: Pick<IAutoMovieHumanParameters, "appearance" | "pigmentation"> & Partial<Pick<IAutoMovieHumanParameters, "body">>,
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
  let finish: IHumanCaptureFinish | undefined;
  function dispose(): void {
    try {
      finish?.dispose();
    } finally {
      instance.dispose();
      template.dispose();
    }
  }

  phase("bounds");
  // Measure the bare figure, so a finished person keeps the shape's cameras.
  const { root: rootGroup, scene, camera, centre, size, response }: IHumanMatrixStage =
    createHumanMatrixStage(person, instance.model.object);

  // An authored person wears hair, brows and lashes in every pose. The listed
  // matrices mount their own choices, or draw a mannequin without any.
  if (author?.appearance !== undefined && !UNFINISHED_POSES.has(pose)) {
    phase("finish");
    try {
      finish = mountHumanCaptureFinish(
        prepared,
        instance,
        author.appearance,
        { appearance: prepareHumanAppearanceMount, lashes: prepareHumanLashMount },
        prepareHumanDrawSource(appearance?.textured.sources),
      );
    } catch (error) {
      dispose();
      throw error;
    }
  }
  /** Draw a matrix under the stage's own response and shadow policy. */
  function light<Scene extends IAutoMovieRenderDrawScene>(matrix: Scene): Scene {
    return { ...matrix, ...response };
  }

  /** Light a matrix and follow each of its placements with the brows and lashes. */
  function wear<Scene extends IAutoMovieRenderDrawScene>(matrix: Scene): Scene {
    const layers: IHumanCaptureFinish | undefined = finish;
    return layers === undefined ? light(matrix) : {
      ...light(matrix),
      seek: async (seconds: number): Promise<void> => {
        await matrix.seek(seconds);
        layers.update();
      },
    };
  }

  phase("matrix");
  if (
    pose === "hair-matrix" ||
    pose === "lash-matrix" ||
    pose === "underwear" ||
    pose === "outfit" ||
    pose === "outfit-cartoon" ||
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
        return light(buildHumanUnderwearMatrix(input, centre, size, prepareHumanUnderwearMount, pose));
      if (pose === "outfit" || pose === "outfit-cartoon") {
        if (author?.body === undefined) throw new Error("An outfit needs the person's body measures.");
        const matrix: IAutoMovieRenderDrawScene =
          buildHumanOutfitMatrix(input, author.body.anatomy, centre, size);
        if (pose === "outfit-cartoon") {
          describeHumanCartoon(rootGroup);
          AutoMovieRenderStyle.bind(scene, HUMAN_CAPTURE_CARTOON);
        }
        return wear(matrix);
      }
      if (pose === "dressed")
        return light(buildHumanDressedMatrix(input, centre, size, {
          ...(appearance === undefined ? {} : { textured: appearance.textured }),
          paint: prepareHumanSkinPaint,
          appearance: prepareHumanAppearanceMount,
          lashes: prepareHumanLashMount,
          garment: prepareHumanUnderwearMount,
        }, author));
      if (pose === "hair-matrix")
        return light(buildHumanCaptureHairMatrix(
          { ...input, mouth },
          prepareHumanDrawSource(appearance?.textured.sources),
        ));
      if (pose === "lash-matrix")
        return light(buildHumanCaptureLashMatrix(
          { ...input, mouth },
          prepareHumanDrawSource(appearance?.textured.sources),
        ));
      if (pose === "abduction" || pose === "hip-flexion" || pose === "arm-closeups" || pose === "leg-closeups")
        return wear(buildHumanCaptureBodyMatrix(input, pose, centre, size));
      if (pose === "body-matrix" || pose === "body-closeups")
        return wear(buildHumanCaptureBodyMatrix(
          input, pose === "body-matrix" ? "matrix" : "closeups", centre, size,
        ));
      if (
        pose === "report" ||
        pose === "tongue-matrix" ||
        pose === "expression-matrix" ||
        pose === "blink-matrix" ||
        pose === "mouth-matrix" ||
        pose === "combined-matrix"
      )
        return wear(buildHumanCaptureActionMatrix(
          { ...input, mouth, bitragionMm: construction?.bitragionMm }, pose, centre, size,
        ));
      const neutralDistance: number = humanCaptureSphereDistance(size / 2);
      return wear(pose === "viseme-matrix"
        ? buildHumanCaptureVisemeMatrix(
            { ...input, mouth },
            { centre, distance: neutralDistance },
          )
        : buildHumanCaptureContactMatrix({
            ...input,
            centre,
            neutralDistance,
          }));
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
  return wear({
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
  });
}

/** Matrices that never draw the author's hair, brows and lashes through `finish`. */
const UNFINISHED_POSES: ReadonlySet<string> = new Set([
  "hair-matrix", "lash-matrix", "dressed", "underwear", "report-dressed",
]);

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
