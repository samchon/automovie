import { AutoMovieCoreConstruction, AutoMovieCoreMath } from "@automovie/core";
import type {
  IAutoMovieConstructionRealization,
  IAutoMovieHumanF1,
  IAutoMovieHumanOralAnatomy,
  IAutoMovieHumanPreparedSkin,
} from "@automovie/interface";

import { AutoMovieHumanF1 } from "../generation/AutoMovieHumanF1";
import type { IHumanSkinPreparationSpec } from "../internal/skin-rig/archive/IHumanSkinPreparationSpec";
import { digestHumanSkinSpec } from "../internal/skin-rig/archive/digestHumanSkinSpec";
import { AutoMovieHumanPreparedSkin } from "../skeleton/AutoMovieHumanPreparedSkin";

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
  const real: IAutoMovieConstructionRealization.IRealization =
    AutoMovieCoreConstruction.realize(
      {
        name: `${spec.revision}.body`,
        root: declared.root,
        fills: declared.fills,
      },
      { chord: spec.chord, sources: declared.sources },
    );
  if (declared.mouth === undefined)
    throw new Error("the specimen declares no mouth to prepare its skin with");
  const mouth: IAutoMovieHumanOralAnatomy = declared.mouth.mouth;
  const eyes: IAutoMovieHumanF1.IPiece[] = AutoMovieHumanF1.eyePieces(
    placed,
    real.chains,
    spec.piecesChord,
  );
  const mouthPieces: IAutoMovieHumanF1.IPiece[] =
    AutoMovieHumanF1.mouthPieces(declared);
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
    ),
  };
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
  if (
    typeof record.construction !== "object" ||
    record.construction === null ||
    Array.isArray(record.construction)
  )
    throw new Error("the preparation spec holds no construction parameters");
  return record as unknown as IHumanSkinPreparationSpec;
}
