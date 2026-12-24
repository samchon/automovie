import type { IAutoMovieVector3 } from "@automovie/interface";

import { mixControls } from "./mixControls";

/** Control values of x, y and z of a direction of the second frame seen from the first one. */
export function pointAxisControls(
  axes: readonly (readonly number[])[],
  direction: IAutoMovieVector3,
): readonly (readonly number[])[] {
  return [0, 1, 2].map((offset: number): readonly number[] =>
    mixControls(
      [axes[offset]!, axes[3 + offset]!, axes[6 + offset]!],
      direction,
    ),
  );
}
