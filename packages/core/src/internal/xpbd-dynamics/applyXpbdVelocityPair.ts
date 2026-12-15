import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { pushXpbdVelocityPair } from "./pushXpbdVelocityPair";

/** Apply a velocity impulse with opposite gains to the two bodies. */
export function applyXpbdVelocityPair(
  first: AutoMovieCoreXpbdBody,
  second: AutoMovieCoreXpbdBody | null,
  p: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  pushXpbdVelocityPair(first, p, armA, 1);
  if (second !== null) pushXpbdVelocityPair(second, p, armB, -1);
}
