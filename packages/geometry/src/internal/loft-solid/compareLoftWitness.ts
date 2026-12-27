import type { ILoftExactWitness } from "./ILoftExactWitness";
import type { ILoftSolid } from "./ILoftSolid";
import { exactLoftWitness } from "./exactLoftWitness";
import { loftWitnessInReach } from "./loftWitnessInReach";
import { sameLoftFeature } from "./sameLoftFeature";

/**
 * Resolve an open-radius decision or a rounded tie before using the ordinal.
 *
 * Each lane carries only the exact distance of its current winner. Losing
 * candidates leave it intact. A certified shared feature also preserves the
 * distance when the winning ordinal changes.
 */
export function compareLoftWitness(
  solid: Pick<ILoftSolid, "positions" | "triangles">, k: number, x: number, y: number, z: number, reach: number,
  d: number, best: number, ceiling: number, nearest: number, s: number, t: number, shared: Float64Array,
  winners: (ILoftExactWitness | undefined)[], lane: number,
): boolean {
  const projected: boolean = d < Infinity;
  if (!projected) return false;
  if (best === Infinity || reach <= 0) return d < best;
  // The current ceiling includes projection and final rounding error.
  // The candidate stores its own projection error beside its shares.
  const error: number = shared[0]! +
    (8 * Number.EPSILON * d +
    8 * Number.MIN_VALUE);
  if (d + error < best - (ceiling - best)) {
    if (winners[lane] !== undefined) winners[lane] = undefined;
    return true;
  }
  if (d - error > ceiling) return false;
  if (nearest < 0) {
    const candidate: ILoftExactWitness = exactLoftWitness(solid, k, x, y, z);
    const inside: boolean = loftWitnessInReach(candidate, reach);
    if (inside) winners[lane] = candidate;
    return inside;
  }
  if (sameLoftFeature(solid, k, nearest, x, y, z, shared[1]!, shared[2]!, s, t))
    return k < nearest;
  const a: ILoftExactWitness = exactLoftWitness(solid, k, x, y, z);
  const b: ILoftExactWitness = winners[lane] ??
    exactLoftWitness(solid, nearest, x, y, z);
  const left: bigint = a.residual * b.denominator;
  const right: bigint = b.residual * a.denominator;
  const closer: boolean = left < right || (left === right && k < nearest);
  winners[lane] = closer ? a : b;
  return closer;
}
