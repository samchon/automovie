import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

import { AutoMovieMotionHumanRefusal } from "../../law/AutoMovieMotionHumanRefusal";

/**
 * Refuse a motion that plans more than one ballistic flight, the base's
 * counted.
 */
export function admitHumanFlights(
  base: IAutoMovieMotionHumanPreparedPart,
  parts: readonly IAutoMovieMotionHumanPreparedPart[],
): void {
  const flights: number = parts.reduce(
    (sum: number, part: IAutoMovieMotionHumanPreparedPart): number =>
      sum + part.flights,
    0,
  );
  if (flights > 1 || (flights === 1 && base.flights > 0))
    throw new AutoMovieMotionHumanRefusal({
      kind: "affordance",
      axis: "flight",
      value: flights,
      reason: "an act plans one ballistic flight at most",
      fix: "plan the second flight in an action of its own",
    });
}
