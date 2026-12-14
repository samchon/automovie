import { AutoMovieCoreHingedArmSwivel } from "@automovie/core";
import type {
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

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
        tolerance: AutoMovieCoreHingedArmSwivel.RESOLUTION,
      };
}
