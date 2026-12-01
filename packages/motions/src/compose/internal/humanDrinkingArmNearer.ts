import type { IAutoMovieMotionHumanDrinkingArm } from "@automovie/interface";
import { HUMAN_TOUCH_ARM_REFERENCE_MARGIN } from "./HUMAN_TOUCH_ARM_REFERENCE_MARGIN";
import { HUMAN_DRINKING_ARM_ABDUCTION } from "./HUMAN_DRINKING_ARM_ABDUCTION";
import { HUMAN_DRINKING_ARM_FLEXION } from "./HUMAN_DRINKING_ARM_FLEXION";

/*
 * The nearer of an arm tried and the nearest so far: the one lying less past
 * what `drinks` admits: the flexion's or the abduction's excess over its
 * bound, the forearm twist's shortfall of the margin, or the excess of the
 * vessel's axis over the miss the search admits, the greatest, all in
 * degrees. The shoulder alone ranked an arm whose forearm stood at its
 * twist's end as nearest, though it was refused for that; and without the
 * vessel's axis an arm inside the whole drinking range, refused only because
 * its hand held the vessel 8.9 degrees off the asked axis, ranked with every
 * other such arm at no excess, so the refusal reported the first tried and
 * not the one nearest to drinking.
 * Parameter nearest: The nearest so far; none before the first.
 * Parameter arm: The arm tried.
 * Parameter at: Where it was tried, in words.
 * Parameter tilt: The most the reached axis may lie off the asked one for the
 * search to admit the arm, degrees.
 * Returns: The nearer.
 */
export function humanDrinkingArmNearer(
  nearest: IAutoMovieMotionHumanDrinkingArm.INearest | undefined,
  arm: IAutoMovieMotionHumanDrinkingArm.IArm,
  at: string,
  tilt: number,
): IAutoMovieMotionHumanDrinkingArm.INearest {
  function past(of: IAutoMovieMotionHumanDrinkingArm.IArm): number {
    return Math.max(
      of.flexion - HUMAN_DRINKING_ARM_FLEXION,
      of.abduction - HUMAN_DRINKING_ARM_ABDUCTION,
      HUMAN_TOUCH_ARM_REFERENCE_MARGIN - of.room,
      of.tilt - tilt,
    );
  }
  return nearest === undefined || past(arm) < past(nearest.arm)
    ? { arm, at }
    : nearest;
}
