import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedFrame,
} from "@automovie/interface";

import type { IFrameRates } from "../least-work/IFrameRates";
import type { RateBound } from "../mass-movement/RateBound";
import type { IMeasureContext } from "./IMeasureContext";
import { boundSeen } from "./boundSeen";

/**
 * Whether it is proved that no one of some frames moves against another over a part without a cut.
 *
 * What stands still against the first one does so against every other.
 */
export function areStill(
  context: IMeasureContext,
  [first, ...others]: readonly IAutoMovieResolvedFrame[],
  part: IAutoMovieMotionInterval,
): boolean {
  return others.every((other) => {
    // A frame that does not move has no rate at any distance.
    const rates: RateBound = boundSeen(context, first!, other, part)?.rates(part.start, part.end, 0) ?? null;
    return rates !== null && rates !== "shorter" && isStill(rates);
  });
}

function isStill({ place, turn }: IFrameRates): boolean {
  return place[1] === 0 && turn[1] === 0;
}
