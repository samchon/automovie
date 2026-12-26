import type { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";

/** Evaluate a garment cut through the supplied suite compiler or the shared bounded session. */
export function cutGarment(
  garment: IAutoMovieGarmentDeclaration,
  compiler: Pick<AutoMovieCompiler, "model"> = archetypeFamilyCompiler,
): IAutoMovieResult<
  IAutoMovieGarmentCut,
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
  IAutoMovieGarmentCut | null
> {
  return compiler.model.product(garment, { type: "cut" });
}
