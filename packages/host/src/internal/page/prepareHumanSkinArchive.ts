import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieModelProducts } from "@automovie/interface";

/** Encode a compiler-verified preparation in the skin worker. */
export function prepareHumanSkinArchive(
  preparation: IAutoMovieModelProducts.ISkinPreparation,
): IAutoMovieModelProducts.ISkinArchive {
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const result = compiler.model.archive("skin", preparation);
    if (!result.success)
      throw new Error(JSON.stringify(result.errors), { cause: result.errors });
    return result.value;
  } finally {
    compiler.close();
  }
}
