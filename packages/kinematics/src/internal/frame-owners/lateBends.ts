import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { delaysOfFrame } from "./delaysOfFrame";

/**
 * Seconds at which frames may bend that are read from some bodies: those of the
 * bodies, and for a frame with a delay the same ones that much later.
 *
 * @param bends Seconds at which the bodies bend, with the first one of each.
 */
export function lateBends(
  bends: readonly number[],
  frames: readonly IAutoMovieResolvedFrame[],
): readonly number[] {
  const delays: ReadonlySet<number> = new Set(frames.flatMap(delaysOfFrame));
  return [
    ...bends,
    ...[...delays]
      .filter((delay) => delay > 0)
      .flatMap((delay) => bends.map((second) => second + delay)),
  ];
}
