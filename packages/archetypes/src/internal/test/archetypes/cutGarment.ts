import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";

/** Evaluate a garment cut in the bounded model session of the suite. */
export function cutGarment(
  garment: IAutoMovieGarmentDeclaration,
): IAutoMovieResult<
  IAutoMovieGarmentCut,
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
  IAutoMovieGarmentCut | null
> {
  return archetypeFamilyCompiler.model.product(garment, { type: "cut" });
}
