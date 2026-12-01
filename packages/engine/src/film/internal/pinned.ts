import { IAutoMovieShotStoryTime } from "@automovie/interface";
import { overflowsBinary64 } from "../../math/internal/overflowsBinary64";

/*
 * The story second of a local second under a pin, or null where its product or
 * sum overflows binary64.
 */
export function pinned(
  pin: IAutoMovieShotStoryTime,
  localSeconds: number,
): number | null {
  const scaled: number = localSeconds * (pin.rate ?? 1);
  if (overflowsBinary64(scaled)) return null;
  const story: number = pin.originSeconds + scaled;
  return overflowsBinary64(story) ? null : story;
}
