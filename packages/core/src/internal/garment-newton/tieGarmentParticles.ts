import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Springs of no length between pairs of particles.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/STITCH.h`,
 * `Compute_Stitch_Energy`, its gradient and its Hessian.
 *
 * @param stiffness Stiffness of one pair in the step's energy.
 */
export function tieGarmentParticles(
  positions: Float64Array,
  pairs: readonly (readonly [number, number])[],
  stiffness: (pair: number) => number,
): IGarmentTerm {
  const block: Float64Array = new Float64Array(9);
  return {
    energy: (): number => {
      let sum: number = 0;
      for (const [i, [a, b]] of pairs.entries())
        for (let k: number = 0; k < 3; ++k)
          sum += stiffness(i) / 2 * (positions[3 * a + k]! - positions[3 * b + k]!) ** 2;
      return sum;
    },
    force: (gradient): void => {
      for (const [i, [a, b]] of pairs.entries())
        for (let k: number = 0; k < 3; ++k) {
          const slope: number = stiffness(i) * (positions[3 * a + k]! - positions[3 * b + k]!);
          gradient[3 * a + k]! += slope;
          gradient[3 * b + k]! -= slope;
        }
    },
    stiffen: (add): void => {
      for (const [i, [a, b]] of pairs.entries()) {
        for (const k of [0, 4, 8]) block[k] = stiffness(i);
        add(a, a, block);
        add(b, b, block);
        for (const k of [0, 4, 8]) block[k] = -stiffness(i);
        add(Math.max(a, b), Math.min(a, b), block);
      }
    },
  };
}
