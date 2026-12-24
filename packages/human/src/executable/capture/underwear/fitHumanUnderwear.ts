import { AutoMovieArchetypeUnderwear } from "@automovie/archetypes";
import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieDressing,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
} from "@automovie/interface";

import { takeHumanProduct } from "../../takeHumanProduct";
import { declareHumanUnderwear } from "./declareHumanUnderwear";

/**
 * Cut the chosen sports set to a person's own measures and fit it.
 *
 * A fit with errors is still given, and its errors go to standard error.
 *
 * @returns The fit, which follows the vertex order of the prepared skin.
 * @throws Error with the findings as its cause when the skin cannot be measured
 *   or there is no fit to draw.
 */
export function fitHumanUnderwear(
  skin: IAutoMovieHumanPreparedSkin,
  underwear: IAutoMovieHumanUnderwear,
): IAutoMovieGarmentStretchFit {
  const dressing: IAutoMovieDressing = declareHumanUnderwear(skin, underwear, undefined, "close");
  const compiler: AutoMovieCompiler = new AutoMovieCompiler();
  try {
    return takeHumanProduct("the fitted sports set", compiler.model.product(
      { ...dressing, coverage: AutoMovieArchetypeUnderwear.COVERAGE }, { type: "fit" },
    ));
  } finally {
    compiler.close();
  }
}
