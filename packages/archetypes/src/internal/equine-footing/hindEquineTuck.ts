import type { IAutoMovieVector3 } from "@automovie/interface";
import type { IQuadrupedLimbPrepared } from "../quadruped-anatomy/IQuadrupedLimbPrepared";
import { prepareQuadrupedLimb as quadrupedLimbPrepare } from "../quadruped-anatomy/prepareQuadrupedLimb";

import type { EquineTuckTuck } from "./EquineTuckTuck";
import { EQUINE_TUCK_SHORTENING } from "./EQUINE_TUCK_SHORTENING";
import { prepareEquineTuck } from "./prepareEquineTuck";

/**
 * One hind's tuck: the hock fold at which the hind's greatest reach, hip to
 * hoof, is its standing length less SHORTENING of the withers.
 * Parameter chain: The hind's neutral joint points.
 * Parameter withers: The height at the withers, metres.
 * Returns: The tuck reader.
 */
export function hindEquineTuck(
  chain: readonly IAutoMovieVector3[],
  withers: number,
): EquineTuckTuck {
  const limb: IQuadrupedLimbPrepared = quadrupedLimbPrepare(chain, false);
  const target: number =
    Math.hypot(
      chain[4]!.x - chain[0]!.x,
      chain[4]!.y - chain[0]!.y,
      chain[4]!.z - chain[0]!.z,
    ) -
    EQUINE_TUCK_SHORTENING * withers;
  let low: number = 0;
  let high: number = 180;
  for (let k: number = 0; k < 48; k++) {
    const middle: number = (low + high) / 2;
    if (limb.range(middle).maximum > target) low = middle;
    else high = middle;
  }
  return prepareEquineTuck(chain, low, false);
}
