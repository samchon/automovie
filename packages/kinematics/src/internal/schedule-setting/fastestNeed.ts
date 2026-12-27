import type { IAutoMovieStagingOpponentLimit } from "@automovie/interface";

/**
 * Least seconds to cover a distance from rest to rest.
 *
 * The integral of min(a t, v, a (T - t)) is the greatest distance in T seconds.
 * Only a cruise of positive duration makes the speed limit decisive.
 */
export function fastestNeed(
  distance: number,
  speed: IAutoMovieStagingOpponentLimit | null,
  acceleration: IAutoMovieStagingOpponentLimit | null,
): INeed | null {
  if (acceleration === null)
    return speed === null ? null : { seconds: distance / speed.limit.value, limit: speed };
  const a: number = acceleration.limit.value;
  if (speed !== null) {
    const v: number = speed.limit.value;
    if (distance / v > v / a)
      return { seconds: distance / v + v / a, limit: speed };
  }
  return { seconds: 2 * Math.sqrt(distance / a), limit: acceleration };
}

/** The least seconds of one movement, with the limit that asks for them. */
interface INeed {
  readonly seconds: number;
  readonly limit: IAutoMovieStagingOpponentLimit;
}
