import { AutoMovieCoreVelocityDt } from "@automovie/core";

/**
 * The seconds a swinging foot is keyed at, from the one it leaves to the one
 * it lands: as many even steps as the displayed frames need, and no fewer
 * than two. The fits under the swing and the leg's track read the same
 * seconds, so every keyed foot stands on a fitted body.
 *
 * @param start The second the foot leaves its support.
 * @param end The second it lands.
 */
export function prepareHumanKeyedSupportSwingTimes(
  start: number,
  end: number,
): number[] {
  const count: number = Math.max(
    2,
    Math.ceil((end - start) / AutoMovieCoreVelocityDt),
  );
  return Array.from({ length: count + 1 }, (_, i: number): number =>
    i === count ? end : start + ((end - start) * i) / count,
  );
}
