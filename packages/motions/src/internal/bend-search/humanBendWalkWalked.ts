import { AutoMovieEngineHingedArmSwivel } from "@automovie/engine";
import type {
  IAutoMovieSwivelNear,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { IHumanBendWalkSearch } from "./IHumanBendWalkSearch";
import type { IHumanBendWalkSolved } from "./IHumanBendWalkSolved";

/**
 * Continue a seeded swivel until it settles on a candidate with zero overshoot.
 *
 * Return null when refinement yields no stable admissible candidate within a
 * turn.
 */
export function humanBendWalkWalked(
  search: IHumanBendWalkSearch,
  seed: IAutoMovieSwivelSeed,
): IHumanBendWalkSolved | null {
  let near: IAutoMovieSwivelNear = {
    ...seed,
    tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION,
  };
  for (let step: number = 0; step * AutoMovieEngineHingedArmSwivel.STEP <= 360; ++step) {
    const found: ReturnType<IHumanBendWalkSearch> = search(near);
    if (typeof found === "string") return null;
    const moved: number = Math.abs(found.seed.swivel - near.swivel);
    if (moved < AutoMovieEngineHingedArmSwivel.STEP - AutoMovieEngineHingedArmSwivel.RESOLUTION)
      return found.candidate.overshoot === 0 ? found : null;
    near = { ...found.seed, tolerance: AutoMovieEngineHingedArmSwivel.RESOLUTION };
  }
  return null;
}
