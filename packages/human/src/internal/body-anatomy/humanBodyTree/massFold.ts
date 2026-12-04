import type { IAutoMovieHumanBodyTree, IAutoMovieHumanMassSource, IAutoMovieHumanNamedSource, IAutoMovieHumanSourceRealization, IAutoMovieLoftContract, IAutoMovieResult } from "@automovie/interface";
import { AutoMovieHumanMassSource } from "../../../generation/AutoMovieHumanMassSource";

export function massFold(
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
      const seed: IAutoMovieResult<IAutoMovieHumanMassSource.ISeed> =
        AutoMovieHumanMassSource.seed(source.part, source.massConnection);
      if (seed.success)
        return {
          ...fold,
          hostFace: seed.value.owner,
          sourceSeed: seed.value,
        };
      detail = seed.reason;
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
