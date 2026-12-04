import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  type IPrepared,
  prepare as quadrupedLimbPrepare,
} from "../../quadruped-anatomy/QuadrupedLimb";

import type { Tuck } from "./Tuck";
import { SHORTENING } from "./SHORTENING";
import { prepare } from "./prepare";

/**
 * One hind's tuck: the hock fold at which the hind's greatest reach, hip to
 * hoof, is its standing length less SHORTENING of the withers.
 * Parameter chain: The hind's neutral joint points.
 * Parameter withers: The height at the withers, metres.
 * Returns: The tuck reader.
 */
export function hind(
  chain: readonly IAutoMovieVector3[],
  withers: number,
): Tuck {
  const limb: IPrepared = quadrupedLimbPrepare(chain, false);
  const target: number =
    Math.hypot(
      chain[4]!.x - chain[0]!.x,
      chain[4]!.y - chain[0]!.y,
      chain[4]!.z - chain[0]!.z,
    ) -
    SHORTENING * withers;
  let low: number = 0;
  let high: number = 180;
  for (let k: number = 0; k < 48; k++) {
    const middle: number = (low + high) / 2;
    if (limb.range(middle).maximum > target) low = middle;
    else high = middle;
  }
  return prepare(chain, low, false);
}
