import { AutoMovieCompiler } from "@automovie/compiler";
import type {
  IAutoMovieCompilerFinding,
  IAutoMovieDressing,
  IAutoMovieGarmentStretchFit,
  IAutoMovieHumanPreparedSkin,
  IAutoMovieHumanUnderwear,
  IAutoMovieModelReader,
  IAutoMovieResult,
} from "@automovie/interface";

import { declareHumanUnderwear } from "./declareHumanUnderwear";

/**
 * Cut the chosen sports set to a person's own measures and fit it.
 *
 * Placement findings belong to the fit even when a later pose meets its limits.
 *
 * @returns The fit in prepared skin order, or null if no layer can be fitted,
 *   with the compiler's ordered findings.
 * @throws Error when the skin cannot be measured for the cut.
 */
export function fitHumanUnderwear(
  skin: IAutoMovieHumanPreparedSkin,
  underwear: IAutoMovieHumanUnderwear,
  compiler?: AutoMovieCompiler,
): IAutoMovieResult<
  IAutoMovieGarmentStretchFit,
  IAutoMovieCompilerFinding<IAutoMovieModelReader.Finding | "stale">,
  IAutoMovieGarmentStretchFit | null
> {
  const dressing: IAutoMovieDressing = declareHumanUnderwear(skin, underwear, undefined, "close");
  const owned: boolean = compiler === undefined;
  const session: AutoMovieCompiler = compiler ?? new AutoMovieCompiler();
  try {
    return session.model.product(dressing, { type: "fit" });
  } finally {
    if (owned) session.close();
  }
}
