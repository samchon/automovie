import type { IAutoMovieVector3 } from "@automovie/interface";

import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";
import type { AutoMovieEngineXpbdBody } from "../../physics/AutoMovieEngineXpbdBody";
import { readXpbdConstraintWeight } from "./readXpbdConstraintWeight";
import { applyXpbdPositionPair } from "./applyXpbdPositionPair";

/** Prepare a compliant scalar positional correction. */
export function prepareXpbdPositionalCorrection(
  alpha: number,
  h: number,
): (
  first: AutoMovieEngineXpbdBody,
  second: AutoMovieEngineXpbdBody | null,
  n: IAutoMovieVector3,
  c: number,
  armA: IAutoMovieVector3,
  armB: IAutoMovieVector3,
  lambda: number,
) => number {
  const tilde: number = alpha / (h * h);
  return (first, second, n, c, armA, armB, lambda) => {
    const total: number =
      readXpbdConstraintWeight(first, n, armA) + readXpbdConstraintWeight(second, n, armB) + tilde;
    if (total <= 0) return 0;
    const delta: number = (c - tilde * lambda) / total;
    applyXpbdPositionPair(first, second, AutoMovieEngineVector3.scale(n, delta), armA, armB);
    return delta;
  };
}
