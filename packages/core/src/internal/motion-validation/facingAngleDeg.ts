import type { IAutoMovieBeatEndActorState } from "@automovie/interface";

import { dot } from "../vectors/vector3/dot";
import { normalize } from "../vectors/vector3/normalize";

/**
 * Normalize both facing vectors, clamp their dot and return acos in degrees.
 *
 * Shared Vector3 arithmetic gives the usual angle for finite nonzero facing
 * vectors.
 *
 * Degenerate zero vectors normalize to zero and therefore yield90deg; malformed
 * snapshots are not separately admitted here.
 *
 * The finite nonzero-facing premise and degree output are stated.
 *
 * Two normalizations, one dot and acos take constant arithmetic.
 *
 * Actor comparisons share the same angle metric without a facing cache.
 *
 * Only a scalar escapes and no vector/snapshot reference is retained.
 */
export function facingAngleDeg(
  a: IAutoMovieBeatEndActorState["facing"],
  b: IAutoMovieBeatEndActorState["facing"],
): number {
  const product: number = dot(normalize(a), normalize(b));
  const clamped: number = Math.min(1, Math.max(-1, product));
  return (Math.acos(clamped) * 180) / Math.PI;
}
