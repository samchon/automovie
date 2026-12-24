import { AutoMovieGeometryMath } from "@automovie/geometry";

import type { ITimingProfile } from "./ITimingProfile";
import { profileSeconds } from "./profileSeconds";
import { squareAt } from "./squareAt";

/** Width to which the share of the fast profile is found. */
const SHARE_TOLERANCE = 1e-15;

/**
 * The mix of the fastest and the slowest profile that takes a duration.
 *
 * Every limit is a linear bound on squared rates, so each mix of two profiles that keep
 * it keeps it too. The seconds fall as the share of the fast one grows. When the slowest
 * profile stands still, the squared rates only scale and the share is known at once.
 *
 * @reference TOPP-RA 8a2a9252, python/toppra/algorithm/reachabilitybased/desired_duration_algorithm.py: a longer duration by mixing the fast and the slow profile. Departure: the share by bisection to the last step of a double, and in closed form from rest to rest.
 */
export function mixProfiles(fast: ITimingProfile, slow: ITimingProfile, duration: number): ITimingProfile {
  const places: number[] = [...new Set([...fast.places, ...slow.places])].sort((a: number, b: number): number => a - b);
  const quick: number[] = places.map((place: number): number => squareAt(fast, place));
  const late: number[] = places.map((place: number): number => squareAt(slow, place));
  const mixed = (share: number): number[] =>
    quick.map((square: number, at: number): number => share * square + (1 - share) * late[at]);
  const share: number = late.every((square: number): boolean => square === 0)
    ? (profileSeconds(fast) / duration) ** 2
    : AutoMovieGeometryMath.bracketedBisection(
      (candidate: number): boolean => profileSeconds({ places, squares: mixed(candidate) }) >= duration,
      0,
      1,
      SHARE_TOLERANCE,
    );
  return { places, squares: mixed(share), reached: places.slice(1).map((): null => null) };
}
