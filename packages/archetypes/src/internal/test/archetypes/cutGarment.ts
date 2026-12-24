import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieGarmentCut,
  IAutoMovieGarmentDeclaration,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

/** Evaluate an independent cut without retaining another case's inputs. */
export function cutGarment(
  garment: IAutoMovieGarmentDeclaration,
): IAutoMovieResult<IAutoMovieGarmentCut, IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">, IAutoMovieGarmentCut | null> {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return compiler.model.product(garment, { type: "cut" });
  } finally {
    compiler.close();
  }
}
