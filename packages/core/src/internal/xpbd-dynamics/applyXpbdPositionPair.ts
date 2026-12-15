import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { moveXpbdPositionPair } from "./moveXpbdPositionPair";

/** Apply a positional impulse with opposite gains to the two bodies. */
export function applyXpbdPositionPair(
  first: AutoMovieCoreXpbdBody,
  second: AutoMovieCoreXpbdBody | null,
  p: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  moveXpbdPositionPair(first, p, armA, 1);
  if (second !== null) moveXpbdPositionPair(second, p, armB, -1);
}
