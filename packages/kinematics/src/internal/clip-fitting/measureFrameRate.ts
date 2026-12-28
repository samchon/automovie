import type { IAutoMovieVector3 } from "@automovie/interface";

import { quaternionAt } from "../frame-reading/quaternionAt";
import type { IClipFrame } from "./IClipFrame";
import type { IClipLink } from "./IClipLink";
import type { IClipNeighbour } from "./IClipNeighbour";
import type { IClipRate } from "./IClipRate";
import { findClipNeighbours } from "./findClipNeighbours";
import { measureClipRate } from "./measureClipRate";
import { measureClipTurning } from "./measureClipTurning";
import { weighClipNeighbours } from "./weighClipNeighbours";

/** How fast the used links of the recording and its numbers change at one sample. */
export function measureFrameRate(
  links: readonly IClipLink[],
  frames: readonly IClipFrame[],
  index: number,
): IClipRate {
  const neighbours: readonly IClipNeighbour[] = findClipNeighbours(
    frames,
    index,
    false,
  );
  const weights = weighClipNeighbours(neighbours);
  const turning: Float64Array = new Float64Array(3 * links.length);
  links.forEach(({ used }, link) => {
    if (!used) return;
    const speed: IAutoMovieVector3 = measureClipTurning(
      (at) => quaternionAt(frames[at]!.turns, 4 * link),
      index,
      neighbours,
      weights,
    );
    turning.set([speed.x, speed.y, speed.z], 3 * link);
  });
  return {
    places: measureClipRate(
      (at) => frames[at]!.places,
      3 * links.length,
      neighbours,
      weights,
    ),
    numbers: measureClipRate(
      (at) => frames[at]!.numbers,
      frames[index]!.numbers.length,
      neighbours,
      weights,
    ),
    turning,
  };
}
