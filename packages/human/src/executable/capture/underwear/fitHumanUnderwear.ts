import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieDressing,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { declareHumanUnderwear } from "./declareHumanUnderwear";

/**
 * Cut the chosen sports set to a person's own measures and fit it.
 *
 * @returns The fit, which follows the vertex order of the prepared skin.
 * @throws Error with the findings as its cause when the skin cannot be measured
 *   or the garments cannot be cut or worn.
 */
export function fitHumanUnderwear(
  skin: IAutoMovieHumanPreparedSkin,
  underwear: IAutoMovieHumanUnderwear,
): IAutoMovieGarmentStretchFit {
  const dressing: IAutoMovieDressing = declareHumanUnderwear(skin, underwear, undefined, "close");
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    const fit = compiler.model.product({ ...dressing, coverage: AutoMovieArchetypeUnderwear.COVERAGE }, { type: "fit" });
    if (!fit.success)
      throw new Error(`Cannot fit the sports set: ${fit.errors.map((error: IAutoMovieCompilerFinding): string =>
        `${error.path}: ${error.reason}`).join(" ")}`, { cause: fit.errors });
    return fit.value;
  } finally {
    compiler.close();
  }
}
