import type { IGarmentTerm } from "./IGarmentTerm";

/**
 * Springs that draw particles to their places.
 *
 * Codim-IPC 9c6cbe3a (Apache-2.0), `Library/FEM/Shell/DIRICHLET.h`,
 * `Compute_DBC_Energy`, its gradient and its Hessian.
 *
 * @param particles The drawn particles.
 * @param targets `XYZ` triple per drawn particle.
 * @param stiffness Stiffness of one drawn particle's spring in the step's energy.
 */
export function drawGarmentParticles(
  positions: Float64Array,
  particles: ArrayLike<number>,
  targets: ArrayLike<number>,
  stiffness: (at: number) => number,
): IGarmentTerm {
  const block: Float64Array = new Float64Array(9);
  const away = (at: number, k: number): number =>
    positions[3 * particles[at]! + k]! - targets[3 * at + k]!;
  return {
    energy: (): number => {
      let sum: number = 0;
      for (let at: number = 0; at < particles.length; ++at)
        sum += stiffness(at) / 2 * (away(at, 0) ** 2 + away(at, 1) ** 2 + away(at, 2) ** 2);
      return sum;
    },
    force: (gradient): void => {
      for (let at: number = 0; at < particles.length; ++at)
        for (let k: number = 0; k < 3; ++k)
          gradient[3 * particles[at]! + k]! += stiffness(at) * away(at, k);
    },
    stiffen: (add): void => {
      for (let at: number = 0; at < particles.length; ++at) {
        for (const k of [0, 4, 8]) block[k] = stiffness(at);
        add(particles[at]!, particles[at]!, block);
      }
    },
  };
}
