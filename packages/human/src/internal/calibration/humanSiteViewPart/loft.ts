import { AutoMovieEngineViewLoft } from "@automovie/engine";
import type { IAutoMovieHumanSourceDefinition, IAutoMovieHumanSourceRealization, IAutoMovieLoftContract, IAutoMovieViewLoft } from "@automovie/interface";

export function loft(
  definition: IAutoMovieHumanSourceDefinition,
): IAutoMovieHumanSourceRealization {
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...definition.diagnostics,
  ];
  if (definition.part === null)
    return { ...definition, loft: null, diagnostics };
  const result: IAutoMovieViewLoft.IResult = AutoMovieEngineViewLoft.create(
    definition.part,
  );
  diagnostics.push(...result.diagnostics);
  return { ...definition, loft: result, diagnostics };
}
