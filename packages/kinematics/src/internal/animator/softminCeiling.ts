import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * Smooth minimum of two scalars with quadratic blending across radius `r`.
 *
 * Returns `min(a, b)` when `|a - b| >= r`, and smoothly rounds the crease over
 * `|a - b| < r` with C1 continuity. Used for pelvis reach ceilings so limbs
 * bend smoothly before full extension without knee popping or physics.
 *
 * @reference [Ajian-Motion](https://github.com/Ajian-Motion/ajian-motion): smooth reach ceiling (`softmin`) in procedural locomotion.
 */
export function softminCeiling(
  desiredY: number,
  chains: readonly softminCeiling.IChainReach[],
  rootPosition: IAutoMovieVector3,
  radius: number = 0.04,
  margin: number = 0.008,
): number {
  let y: number = desiredY;
  for (let i: number = 0; i < chains.length; ++i) {
    const chain: softminCeiling.IChainReach = chains[i]!;
    const dx: number = rootPosition.x + chain.hipOffset.x - chain.target.x;
    const dz: number = rootPosition.z + chain.hipOffset.z - chain.target.z;
    const maxReach: number = Math.max(0, chain.reach - margin);
    const horizSq: number = dx * dx + dz * dz;
    const vert: number = horizSq >= maxReach * maxReach
      ? 0
      : Math.sqrt(maxReach * maxReach - horizSq);
    const capY: number = chain.target.y - chain.hipOffset.y + vert;
    y = softminCeiling.softmin(y, capY, radius);
  }
  return y;
}

export namespace softminCeiling {
  /** One chain's reach constraint against a planted or targeted distal pivot. */
  export interface IChainReach {
    /** Upper-joint pivot offset from the root in world axes at the current heading. */
    readonly hipOffset: IAutoMovieVector3;

    /** Desired end-joint (ankle/wrist) pivot position in world axes. */
    readonly target: IAutoMovieVector3;

    /** Total straight-line chain length (`upperLength + lowerLength`). */
    readonly reach: number;
  }

  /** Smooth C1 minimum of `a` and `b` with blend radius `r >= 0`. */
  export function softmin(a: number, b: number, r: number): number {
    if (r <= 0) return a < b ? a : b;
    const h: number = Math.max(r - Math.abs(a - b), 0) / r;
    return (a < b ? a : b) - h * h * r * 0.25;
  }
}
