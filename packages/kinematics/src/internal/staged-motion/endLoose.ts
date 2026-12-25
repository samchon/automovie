import type { IAutoMovieStagedLoose } from "@automovie/interface";

/**
 * End a block of stored states at a second inside it.
 *
 * The step behind the second stays, because a point between two steps follows both of them.
 */
export function endLoose(
  block: IAutoMovieStagedLoose,
  end: number,
): IAutoMovieStagedLoose {
  const { interval: { start }, step, points, places, speeds } = block;
  const steps: number = places.length / (3 * points);
  let kept: number = 1;
  while (kept < steps && start + (kept - 1) * step < end) ++kept;
  return {
    ...block,
    interval: { start, end },
    places: places.slice(0, 3 * points * kept),
    speeds: speeds.slice(0, 3 * points * kept),
  };
}
