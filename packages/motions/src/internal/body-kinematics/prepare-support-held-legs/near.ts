import type {
  IAutoMovieSwivelSeed,
  IAutoMovieSwivelNear,
} from "@automovie/interface";
import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";

/**
 * The continuation of a leg's seed.
 */
export function near(
  seed: IAutoMovieSwivelSeed | null | undefined,
): IAutoMovieSwivelNear | undefined {
  return seed === null || seed === undefined
    ? undefined
    : {
        branch: seed.branch,
        swivel: seed.swivel,
        tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
      };
}
