import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieCoreXpbdBody } from "../../physics/solver/AutoMovieCoreXpbdBody";
import { scale as scaleVector3 } from "../vectors/vector3/scale";
import { applyXpbdPositionPair } from "./applyXpbdPositionPair";
import { readXpbdConstraintWeight } from "./readXpbdConstraintWeight";

/** Prepare a compliant scalar positional correction. */
export function prepareXpbdPositionalCorrection(
  alpha: number,
  h: number,
): (
  first: AutoMovieCoreXpbdBody,
  second: AutoMovieCoreXpbdBody | null,
  n: IAutoMovieVector3,
  c: number,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
  lambda: number,
) => number {
  const tilde: number = alpha / (h * h);
  return (first, second, n, c, armA, armB, lambda) => {
    const total: number =
      readXpbdConstraintWeight(first, n, armA) +
        readXpbdConstraintWeight(second, n, armB) +
        tilde;
    if (total <= 0) return 0;
    const delta: number = (c - tilde * lambda) / total;
    applyXpbdPositionPair(first, second, scaleVector3(n, delta), armA, armB);
    return delta;
  };
}
