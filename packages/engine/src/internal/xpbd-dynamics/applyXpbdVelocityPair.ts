import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { pushXpbdVelocityPair } from "./pushXpbdVelocityPair";

/** Apply a velocity impulse with opposite gains to the two bodies. */
export function applyXpbdVelocityPair(
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  p: IAutoMovieVector3,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
): void {
  pushXpbdVelocityPair(first, p, armA, 1);
  if (second !== null) pushXpbdVelocityPair(second, p, armB, -1);
}
