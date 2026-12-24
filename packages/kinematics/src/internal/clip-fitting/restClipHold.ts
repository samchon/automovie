import type {
  IAutoMovieDirections,
  IAutoMovieVector3,
} from "@automovie/interface";

import { CLIP_DIRECTIONS } from "./CLIP_DIRECTIONS";
import type { IClipHold } from "./IClipHold";

/** What a touch holds, each direction that is `rested` held at its fitted value. */
export function restClipHold(
  hold: IAutoMovieDirections,
  { place, turn }: IClipHold,
): IAutoMovieDirections {
  const fitted: IAutoMovieVector3[] = [place, turn];
  return {
    ...hold,
    ...Object.fromEntries(CLIP_DIRECTIONS.flatMap((direction, index) => (hold[direction]?.type === "rested"
      ? [[direction, { type: "held", value: fitted[index < 3 ? 0 : 1]![(["x", "y", "z"] as const)[index % 3]!] }]]
      : []))),
  };
}
