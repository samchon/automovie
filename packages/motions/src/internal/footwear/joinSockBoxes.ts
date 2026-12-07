import type {
  IAutoMoviePropBox,
  IAutoMovieVector3,
} from "@automovie/interface";

import { encloseSockPoints } from "./encloseSockPoints";

/** Bound several boxes in one. */
export function joinSockBoxes(
  boxes: readonly IAutoMoviePropBox[],
): IAutoMoviePropBox {
  return encloseSockPoints(
    boxes.flatMap(({ min, max }): IAutoMovieVector3[] => [min, max]),
  );
}
