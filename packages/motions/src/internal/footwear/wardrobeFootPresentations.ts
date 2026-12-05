import type { AutoMovieHumanSide } from "@automovie/interface";

import type { IWardrobeFootPresentation } from "./IWardrobeFootPresentation";

/**
 * Geometric footings at the studied seated knee flexion (77 plus or minus
 * 9 degrees for the right foot, 78 for the left, Hyodo et al. 2017, tasks
 * 6 and 7, Table 2). The same-side foot can tighten first, and the
 * cross-body foot can extend first. Each footing chooses its feasible lean
 * from its real wrist targets before the arm prepares any motion.
 * Parameter side: The working foot.
 * Parameter hand: The hand that works the footwear.
 * Returns: The presentations.
 */
export function wardrobeFootPresentations(
  side: AutoMovieHumanSide,
  hand: AutoMovieHumanSide,
): IWardrobeFootPresentation[] {
  const mean: number = side === "left" ? 78 : 77;
  const away: number =
    hand === side ? ABDUCTION - SPREAD : ABDUCTION + SPREAD;
  const knees: readonly number[] =
    hand === side ? [mean, mean + 9, mean - 9] : [mean - 9, mean, mean + 9];
  return knees.flatMap((knee) =>
    [ABDUCTION, away].map(
      (abduction): IWardrobeFootPresentation => ({ knee, abduction, lean: "auto" }),
    ),
  );
}

/**
 * The hip's abduction in the seated reach to the left foot, degrees (Hyodo et
 * al. 2017, task 7, Table 2).
 */
const ABDUCTION: number = 11;

/**
 * The standard deviation of `ABDUCTION`, degrees.
 */
const SPREAD: number = 9;
