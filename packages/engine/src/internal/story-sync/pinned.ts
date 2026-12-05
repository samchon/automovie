import { IAutoMovieShotStoryTime } from "@automovie/interface";

import { AutoMovieEngineMath } from "../../math/AutoMovieEngineMath";

/**
 * The story second of a local second under a pin, or null where its product or
 * sum overflows binary64.
 */
export function pinned(
  pin: IAutoMovieShotStoryTime,
  localSeconds: number,
): number | null {
  const scaled: number = localSeconds * (pin.rate ?? 1);
  if (AutoMovieEngineMath.overflowsBinary64(scaled)) return null;
  const story: number = pin.originSeconds + scaled;
  return AutoMovieEngineMath.overflowsBinary64(story) ? null : story;
}
