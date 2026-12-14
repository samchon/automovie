import { AutoMovieCoreConstruction } from "@automovie/core";
import type {
  IAutoMovieCaptureInstant,
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanSkinPreparationStage,
  IAutoMovieMark,
  IAutoMovieMesh,
} from "@automovie/interface";
import {
  AutoMovieRenderPreparedModel,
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
import type { IHumanCaptureCloseupEntry } from "../capture/IHumanCaptureCloseupEntry";
import type { IHumanCapturePieceReport } from "../capture/IHumanCapturePieceReport";
import { buildHumanCaptureActionMatrix } from "../capture/buildHumanCaptureActionMatrix";
import { buildHumanCaptureBodyMatrix } from "../capture/buildHumanCaptureBodyMatrix";
import { buildHumanCaptureContactMatrix } from "../capture/buildHumanCaptureContactMatrix";
import { buildHumanCaptureVisemeMatrix } from "../capture/buildHumanCaptureVisemeMatrix";
import { humanCaptureSkinOptions } from "../capture/humanCaptureSkinOptions";
import { humanCaptureSphereDistance } from "../capture/humanCaptureSphereDistance";
import type { IHumanCaptureSkinFallback } from "../capture/IHumanCaptureSkinFallback";
import { loadHumanCaptureSkin } from "../capture/loadHumanCaptureSkin";
import { poseFromCaptureMatrix } from "../capture/poseFromCaptureMatrix";
import { AutoMovieHumanF1 } from "../generation/AutoMovieHumanF1";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { readPreparedMeshBuffers } from "../internal/skin-rig/archive/readPreparedMeshBuffers";
import { f1SpecimenDigest } from "./f1SpecimenDigest";
import { hydrateHumanSkinMouthLod } from "./hydrateHumanSkinMouthLod";
import { serializeHumanMasterLodProfile } from "./serializeHumanMasterLodProfile";

/*
 * The Human figure as the subjects a draw-only page offers: every person the
 * package defines, by name, in each pose it is drawn in, for
 * `automovie capture --module src/executable/subjects.ts` and the inspector.
 *
 * `f1` draws the static reference realization. Each posed subject binds
 * its skin once. `f1@pose-matrix` and `f1@pose-closeups` use the driven
 * body for the ROM sweep and joint close-ups. `f1@pose-matrix-corrective`
 * is the earlier rig's DQ baseline for `f1@pose-matrix-lbs` and
 * `f1@pose-matrix-nocorrective`. `f1@body-matrix` and `f1@body-closeups` seek the
 * same way across the whole-body comparison (#5118) that
 * `listHumanCaptureBodyFrames` lists, one frame per second. Whole-body
 * views use a fixed distance that includes raised hands. Each closeup
 * follows its region's bone at that region's distance.
 * `f1@expression-matrix` draws each facial channel and preset, partial
 * strengths and combinations of emotion, blink and gaze. `f1@mouth-matrix`
 * covers the jaw and tongue ranges. `f1@combined-matrix` combines body poses,
 * facial actions and dialogue. `f1@tongue-matrix` shows the tongue at rest and
 * each field at its extremes with `jawOpen` at 0.8 (#5090). Press has
 * only a positive extreme. Both the front and upper cameras follow the
 * tongue blade. `f1@contact-matrix` seeks across the poses of
 * the skin's self-contact (#5093) that `listHumanCaptureContactPoses` lists,
 * marking each pose's crossing triangles and reporting its region pairs.
 * `f1@contact-matrix-before` draws the same poses without skin contact.
 * `f1@viseme-matrix` draws each viseme and a spoken phrase (#5092).
 */
export function subjects(): Readonly<
  Record<string, IAutoMovieRenderDrawSubject>
> {
  return Object.fromEntries(
    AutoMovieHumanCaptureSubjects.list().map(
      (name: string): [string, IAutoMovieRenderDrawSubject] => [
        name,
        { create: (): Promise<IAutoMovieRenderDrawScene> => build(name) },
      ],
    ),
  );
}

const RASTER: number = 960;

/**
 * Start the skin load from its pre-realization spec alone, so a warm cache
 * hit runs no construction or realization in the page at all. The fallback
 * closure holds the only reference to the construction inputs, and it dies
 * with the loader: a hit never pays for them.
 */
function loadMatrixInputs(
  person: string,
  pose: string,
  phase: (name: string) => void,
): Promise<IAutoMovieHumanPreparedSkin> {
  const spec: IHumanSkinPreparationSpec = {
    revision: person,
    ...serializeHumanMasterLodProfile(AutoMovieHumanF1.masterLod()),
    ...humanCaptureSkinOptions(pose),
    specimenDigest: f1SpecimenDigest(),
  };
  return loadHumanCaptureSkin(spec, {
    entry: "src/executable/prepareHumanSkinArchive.ts",
    fallback: (): IHumanCaptureSkinFallback =>
      constructSkinInputs(spec, phase),
  });
}

/** Realize the body and pieces once, when only the page itself can prepare. */
function constructSkinInputs(
  spec: IHumanSkinPreparationSpec,
  phase: (name: string) => void,
): IHumanCaptureSkinFallback {
  const person: string = spec.revision;
  phase("construction");
  const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
  const declared: IAutoMovieHumanF1.IConstruction =
    AutoMovieHumanF1.constructionFrom(
      placed,
      spec.construction.sampling.layerMm,
      undefined,
      spec.construction,
    );
  phase("realization");
  const chords: Map<string, number> | undefined =
    spec.chords === undefined
      ? undefined
      : new Map<string, number>(Object.entries(spec.chords));
  const grid: Map<string, IAutoMovieConstructionRealization.IFaceGrid> | undefined =
    spec.grid === undefined
      ? undefined
      : new Map<string, IAutoMovieConstructionRealization.IFaceGrid>(
          Object.entries(spec.grid),
        );
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieCoreConstruction.realize(
      { name: `${person}.body`, root: declared.root, fills: declared.fills },
      {
        chord: spec.chord,
        ...(chords === undefined ? {} : { chords }),
        ...(grid === undefined ? {} : { grid }),
        sources: declared.sources,
      },
    );
  phase("pieces");
  const eyeGrid: Map<string, IAutoMovieConstructionRealization.IFaceGrid> | undefined =
    spec.eyeGrid === undefined
      ? undefined
      : new Map<string, IAutoMovieConstructionRealization.IFaceGrid>(
          Object.entries(spec.eyeGrid),
        );
  const eyes: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.eyePieces(
    placed,
    real.chains,
    spec.piecesChord,
    undefined,
    eyeGrid,
  );
  if (declared.mouth === undefined)
    throw new Error(`${person} declares no mouth to prepare its skin with`);
  const mouth: IAutoMovieHumanOralAnatomy = declared.mouth.mouth;
  const mouthPieces: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.mouthPieces(
    declared,
    undefined,
    hydrateHumanSkinMouthLod(spec.mouthLod),
  );
  return {
    mesh: real.mesh,
    frames: placed.frames,
    options: {
      revision: spec.revision,
      ...(spec.skeletonId === undefined ? {} : { skeletonId: spec.skeletonId }),
      ...(spec.method === undefined ? {} : { method: spec.method }),
      ...(spec.correctives === undefined ? {} : { correctives: spec.correctives }),
      ...(spec.contact === undefined ? {} : { contact: spec.contact }),
      ...(spec.bodyRig === undefined ? {} : { bodyRig: spec.bodyRig }),
      onContactProgress: (part: string): void => phase(`contact.${part}`),
      onStage: (stage: IAutoMovieHumanSkinPreparationStage): void =>
        console.info("human.skin.stage " + JSON.stringify(stage)),
      eyePieces: eyes,
      mouthPieces,
      mouth,
      faceLandmarks: AutoMovieHumanF1.faceLandmarks(declared),
      diagnostics: real.diagnostics,
      pieceDiagnostics: Object.fromEntries(
        [...eyes, ...mouthPieces].map(
          (piece: IAutoMovieHumanF1.IPiece): [string, readonly string[]] => [
            piece.name,
            piece.diagnostics,
          ],
        ),
      ),
    },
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

async function buildPoseMatrix(
  person: string,
  pose: string,
): Promise<IAutoMovieRenderDrawScene> {
  const start: number = performance.now();
  // A warm cache load runs no realization at all; a cold one realizes inside
  // the loader's fallback. Mark phase entry so a timeout still identifies
  // the last operation that started.
  function phase(name: string): void {
    console.info("human.skin.stage " + JSON.stringify({
      phase: name,
      subjectElapsedMs: performance.now() - start,
    }));
  }
  const prepared: IAutoMovieHumanPreparedSkin = await loadMatrixInputs(
    person,
    pose,
    phase,
  );
  // The skin carries the construction's provenance, so a cache hit reports
  // the same geometry diagnostics a cold preparation would.
  reportSkinGeometry(prepared);
  const mouth: IAutoMovieHumanOralAnatomy = prepared.mouth;
  phase("render");
  const template: IAutoMovieRenderPreparedModel =
    AutoMovieRenderPreparedModel.prepare(prepared.model);
  phase("instance");
  const instance: IAutoMovieRenderModelInstance = template.instantiate(
    prepared.jointAxes,
    prepared.restFrames,
  );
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
    pose === "body-matrix" ||
    pose === "body-closeups" ||
    pose === "contact-matrix" ||
    pose === "contact-matrix-before" ||
    pose === "tongue-matrix" ||
    pose === "expression-matrix" ||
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
      if (pose === "body-matrix" || pose === "body-closeups")
        return buildHumanCaptureBodyMatrix(
          input, pose === "body-matrix" ? "matrix" : "closeups", centre, size,
        );
      if (pose === "tongue-matrix" || pose === "expression-matrix" || pose === "mouth-matrix" || pose === "combined-matrix")
        return buildHumanCaptureActionMatrix({ ...input, mouth }, pose, centre, size);
      const neutralDistance: number = humanCaptureSphereDistance(size / 2);
      return pose === "viseme-matrix"
        ? buildHumanCaptureVisemeMatrix(
            { ...input, mouth },
            { centre, distance: neutralDistance },
          )
        : buildHumanCaptureContactMatrix({ ...input, centre, neutralDistance });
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
      ({ name }: (typeof selection)[number], seconds: number): IAutoMovieCaptureInstant => ({ label: name, seconds }),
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

async function build(name: string): Promise<IAutoMovieRenderDrawScene> {
  const resolved: ReturnType<typeof AutoMovieHumanCaptureSubject.resolve> =
    AutoMovieHumanCaptureSubject.resolve({ name });
  if (resolved.pose !== "reference")
    return buildPoseMatrix(resolved.person, resolved.pose);

  const built: ReturnType<typeof AutoMovieHumanCaptureFigure.build> =
    AutoMovieHumanCaptureFigure.build({ name });
  if (!built.success) for (const error of built.errors) console.error(error);
  for (const warning of built.warnings ?? []) console.warn(warning);
  const figure: AutoMovieHumanCaptureFigure.IOutput = built.value;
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
    .add(
      new THREE.Vector3(0.6, 0.1, 1)
        .normalize()
        .multiplyScalar(humanCaptureSphereDistance(size / 2)),
    );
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
