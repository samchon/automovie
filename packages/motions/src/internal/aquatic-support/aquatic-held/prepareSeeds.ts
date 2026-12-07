import { AutoMovieEngineKeyframeSearch } from "@automovie/engine";
import type {
  AutoMovieHumanLimb,
  IAutoMovieSwivelSeed,
} from "@automovie/interface";

import type { ITrajectoryLimbSwivelKnotsSwivelKnot } from "../../limb-swivel/ITrajectoryLimbSwivelKnotsSwivelKnot";
import type { TrajectoryLimbSwivelKnotsRates } from "../../limb-swivel/TrajectoryLimbSwivelKnotsRates";
import { prepareTrajectoryLimbSwivelKnotsBetween } from "../../limb-swivel/prepareTrajectoryLimbSwivelKnotsBetween";
import type { IHeld as IAquaticHeldHeld } from "./IHeld";

/**
 * The seeds at a second between the fitted knots: the first knot's before it
 * and the last's after it.
 */
export function prepareSeeds(
  knots: readonly ITrajectoryLimbSwivelKnotsSwivelKnot[],
  rates: readonly TrajectoryLimbSwivelKnotsRates[],
): IAquaticHeldHeld["seeds"] {
  const index = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    knots.length,
    (i) => knots[i]!.time,
  );
  const intervals = knots
    .slice(0, -1)
    .map((knot, i) =>
      prepareTrajectoryLimbSwivelKnotsBetween(
        knot,
        knots[i + 1]!,
        rates[i]!,
        rates[i + 1]!,
      ),
    );
  return (
    t: number,
  ): Readonly<Partial<Record<AutoMovieHumanLimb, IAutoMovieSwivelSeed>>> => {
    const i: number = Math.max(0, index(t) - 1);
    return i + 1 === knots.length || t <= knots[0]!.time
      ? knots[i]!.seeds
      : intervals[i]!(t);
  };
}
