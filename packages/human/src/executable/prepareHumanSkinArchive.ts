import { AutoMovieCoreConstruction, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import { AutoMovieHumanF1 } from "../generation/AutoMovieHumanF1";
import type { IHumanContactWorkerDispatch } from "../internal/self-contact/IHumanContactWorkerDispatch";
import { createHumanContactWorkerDispatch as createContactWorkerDispatchOwner } from "../internal/self-contact/createHumanContactWorkerDispatch";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "../internal/skin-rig/archive/digestHumanSkinSpec";
import { AutoMovieHumanPreparedSkin } from "../skeleton/AutoMovieHumanPreparedSkin";
import type { IHumanSkinArchiveHost } from "./IHumanSkinArchiveHost";
import { hydrateHumanSkinMouthLod } from "./hydrateHumanSkinMouthLod";

/**
 * Prepare one realistic skin archive from its pre-realization spec, for the
 * local cache host's preparation child. The spec carries only root inputs —
 * the specimen's construction parameter preset content, the tessellation
 * chords and the static preparation flags — because the realized mesh,
 * segment frames, mouth anatomy, landmarks and pieces all derive
 * deterministically from them. This entry rebuilds those derived inputs,
 * prepares, encodes and reports the spec content identity, which the host
 * compares with the browser's request before publishing the archive.
 *
 * The cache host accepts up to one GiB per archive.
 */
export async function prepareHumanSkinArchive(
  input: unknown,
  host?: IHumanSkinArchiveHost,
): Promise<{ identity: string; archive: Uint8Array }> {
  const spec: IHumanSkinPreparationSpec = readSpec(input);
  const identity: string = digestHumanSkinSpec(spec);
  const placed: IAutoMovieHumanF1.IAssembly = AutoMovieHumanF1.assemble();
  const declared: IAutoMovieHumanF1.IConstruction =
    AutoMovieHumanF1.constructionFrom(
      placed,
      spec.construction.sampling.layerMm,
      undefined,
      spec.construction,
    );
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
      {
        name: `${spec.revision}.body`,
        root: declared.root,
        fills: declared.fills,
      },
      {
        chord: spec.chord,
        ...(chords === undefined ? {} : { chords }),
        ...(grid === undefined ? {} : { grid }),
        sources: declared.sources,
      },
    );
  if (declared.mouth === undefined)
    throw new Error("the specimen declares no mouth to prepare its skin with");
  const mouth: IAutoMovieHumanOralAnatomy = declared.mouth.mouth;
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
  const mouthPieces: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.mouthPieces(
    declared,
    undefined,
    hydrateHumanSkinMouthLod(spec.mouthLod),
  );
  const prepared: IAutoMovieHumanPreparedSkin =
    AutoMovieHumanPreparedSkin.prepare(real.mesh, placed.frames, {
      revision: spec.revision,
      ...(spec.skeletonId === undefined ? {} : { skeletonId: spec.skeletonId }),
      ...(spec.method === undefined ? {} : { method: spec.method }),
      ...(spec.correctives === undefined
        ? {}
        : { correctives: spec.correctives }),
      ...(spec.contact === undefined ? {} : { contact: spec.contact }),
      ...(spec.bodyRig === undefined ? {} : { bodyRig: spec.bodyRig }),
      ...(host?.runContact === undefined
        ? {}
        : { runContact: host.runContact }),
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
    });
  return {
    identity,
    archive: AutoMovieHumanPreparedSkin.encode(
      prepared,
      identity,
      AutoMovieCoreMath.pow(1024, 3),
      spec.includeCoordinates === undefined
        ? undefined
        : { includeCoordinates: spec.includeCoordinates },
    ),
  };
}

/** Companion worker-thread dispatcher attached to `prepareHumanSkinArchive`. */
export namespace prepareHumanSkinArchive {
  /**
   * Create the pure worker-side self-contact dispatcher for `@automovie/cli`'s
   * bundled `worker_threads` preparation host. Keeps `@automovie/human` free of
   * `node:` imports while giving worker threads the exact same evaluator the
   * synchronous path uses.
   */
  export function createWorkerDispatch(): IHumanContactWorkerDispatch {
    return createContactWorkerDispatchOwner();
  }
}

/** Validate the small JSON document the cache host forwards. */
function readSpec(input: unknown): IHumanSkinPreparationSpec {
  if (typeof input !== "object" || input === null || Array.isArray(input))
    throw new Error("the preparation spec is not an object");
  const record: Record<string, unknown> = input as Record<string, unknown>;
  if (typeof record.revision !== "string" || record.revision.length === 0)
    throw new Error("the preparation spec holds no revision");
  for (const key of ["chord", "piecesChord"] as const)
    if (
      typeof record[key] !== "number" ||
      !Number.isFinite(record[key]) ||
      (record[key] as number) <= 0
    )
      throw new Error(`the preparation spec holds no ${key}`);
  if (record.chords !== undefined) {
    if (
      typeof record.chords !== "object" ||
      record.chords === null ||
      Array.isArray(record.chords)
    )
      throw new Error("the preparation spec holds invalid chords");
    for (const [face, value] of Object.entries(
      record.chords as Record<string, unknown>,
    ))
      if (typeof value !== "number" || !Number.isFinite(value) || value <= 0)
        throw new Error(`the preparation spec holds invalid chord for ${face}`);
  }
  if (record.grid !== undefined) {
    if (
      typeof record.grid !== "object" ||
      record.grid === null ||
      Array.isArray(record.grid)
    )
      throw new Error("the preparation spec holds invalid grid");
  }
  if (record.eyeGrid !== undefined) {
    if (
      typeof record.eyeGrid !== "object" ||
      record.eyeGrid === null ||
      Array.isArray(record.eyeGrid)
    )
      throw new Error("the preparation spec holds invalid eyeGrid");
  }
  if (record.mouthLod !== undefined) {
    if (
      typeof record.mouthLod !== "object" ||
      record.mouthLod === null ||
      Array.isArray(record.mouthLod)
    )
      throw new Error("the preparation spec holds invalid mouthLod");
    const mouthRecord: Record<string, unknown> = record.mouthLod as Record<
      string,
      unknown
    >;
    if (
      typeof mouthRecord.chord !== "number" ||
      !Number.isFinite(mouthRecord.chord) ||
      mouthRecord.chord <= 0
    )
      throw new Error("the preparation spec holds invalid mouthLod.chord");
  }
  if (
    record.specimenDigest !== undefined &&
    typeof record.specimenDigest !== "string"
  )
    throw new Error("the preparation spec holds invalid specimenDigest");
  if (
    record.includeCoordinates !== undefined &&
    typeof record.includeCoordinates !== "boolean"
  )
    throw new Error("the preparation spec holds invalid includeCoordinates");
  if (
    typeof record.construction !== "object" ||
    record.construction === null ||
    Array.isArray(record.construction)
  )
    throw new Error("the preparation spec holds no construction parameters");
  return record as unknown as IHumanSkinPreparationSpec;
}
