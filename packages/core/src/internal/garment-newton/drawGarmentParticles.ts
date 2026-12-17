import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Springs that draw consecutive particles to their places.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/DIRICHLET.h`,
 * `Compute_DBC_Energy`, its gradient and its Hessian.
 *
 * @param first Index of the first drawn particle.
 * @param targets `XYZ` triple per drawn particle.
 * @param stiffness Stiffness of one particle's spring in the step's energy.
 */
export function drawGarmentParticles(
  positions: Float64Array,
  first: number,
  targets: ArrayLike<number>,
  stiffness: (at: number) => number,
): IGarmentTerm {
  const block: Float64Array = new Float64Array(9);
  const away = (i: number): number => positions[3 * first + i]! - targets[i]!;
  return {
    energy: (): number => {
      let sum: number = 0;
      for (let i: number = 0; i < targets.length; ++i)
        sum += stiffness(Math.floor(i / 3)) / 2 * away(i) ** 2;
      return sum;
    },
    force: (gradient): void => {
      for (let i: number = 0; i < targets.length; ++i)
        gradient[3 * first + i]! += stiffness(Math.floor(i / 3)) * away(i);
    },
    stiffen: (add): void => {
      for (let i: number = 0; i < targets.length / 3; ++i) {
        for (const k of [0, 4, 8]) block[k] = stiffness(i);
        add(first + i, first + i, block);
      }
    },
  };
}
