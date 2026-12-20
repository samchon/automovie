import { AutoMovieGeometryViewLoft } from "@automovie/geometry";
import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanSourceRealization,
  IAutoMovieLoftContract,
  IAutoMovieViewLoft,
} from "@automovie/interface";

/** Loft this exact prepared part once; copy diagnostics so the shared definition remains unchanged. */
export function humanSiteViewPartLoft(
  definition: IAutoMovieHumanSourceDefinition,
): IAutoMovieHumanSourceRealization {
  const diagnostics: IAutoMovieLoftContract.IDiagnostic[] = [
    ...definition.diagnostics,
  ];
  if (definition.part === null)
    return { ...definition, loft: null, diagnostics };
  const result: IAutoMovieViewLoft.IResult = AutoMovieGeometryViewLoft.create(
    definition.part,
  );
  diagnostics.push(...result.diagnostics);
  return { ...definition, loft: result, diagnostics };
}
