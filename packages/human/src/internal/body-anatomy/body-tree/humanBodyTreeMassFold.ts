import type {
  IAutoMovieGeometryError,
  IAutoMovieHumanBodyTree,
  IAutoMovieHumanMassSource,
  IAutoMovieHumanNamedSource,
  IAutoMovieHumanSourceRealization,
  IAutoMovieLoftContract,
  IAutoMovieResult,
} from "@automovie/interface";

import { humanMassDiagnostics } from "../mass-part/humanMassDiagnostics";
import { humanMassSourceSeed } from "../mass-source/humanMassSourceSeed";

/**
 * Resolve a declared mass fold only when assembling its actual tree.
 */
export function humanBodyTreeMassFold(
  fold: IAutoMovieHumanBodyTree.IFold,
  sources: readonly IAutoMovieHumanNamedSource[],
  diagnostics: IAutoMovieLoftContract.IDiagnostic[],
): IAutoMovieHumanBodyTree.IFold | null {
  const source: IAutoMovieHumanSourceRealization | undefined = sources
    .filter(
      (source: IAutoMovieHumanNamedSource): boolean =>
        source.name === fold.partFace,
    )
    .at(-1)?.result;
  let detail: string;
  try {
    if (
      source?.part === undefined ||
      source.part === null ||
      source.massConnection === undefined
    )
      detail =
        "The actual mass original or its consumed parent connection is unavailable";
    else {
      const seed: IAutoMovieResult<IAutoMovieHumanMassSource.ISeed, IAutoMovieGeometryError, null> =
        humanMassSourceSeed(source.part, source.massConnection);
      diagnostics.push(...humanMassDiagnostics(
        `fold.${fold.partFace}`,
        "parent source seed",
        seed,
      ));
      if (!seed.success) return null;
      return {
        ...fold,
        hostFace: seed.value.owner,
        sourceSeed: seed.value,
      };
    }
  } catch (error: unknown) {
    detail = error instanceof Error ? error.message : String(error);
  }
  diagnostics.push({
    producer: `fold.${fold.partFace}`,
    level: 3,
    contract: "parent source seed",
    detail,
  });
  return null;
}
