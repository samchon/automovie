import type { AutoMovieCoreXpbdArticulation } from "../../physics/solver/AutoMovieCoreXpbdArticulation";

/**
 * A patch's cone on its whole friction: mu times the contact passes' normal
 * plus the rows' normal impulses, at least zero.
 */
export function coneXpbdSupportComplementarity(
  patch: AutoMovieCoreXpbdArticulation.IPatch,
  lambda: readonly number[],
): number {
  const normal: number = patch.normals.reduce(
    (sum: number, r: number): number => sum + lambda[r]!,
    0,
  );
  return Math.max(0, patch.friction * (patch.normal + normal));
}
