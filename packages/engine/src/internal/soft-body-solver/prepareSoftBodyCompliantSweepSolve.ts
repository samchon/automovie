import type {
  IAutoMovieSolveSoftBodyCompliantSweep,
} from "@automovie/interface";

import type { ISoftBodyEdge } from "../soft-body-lattice/ISoftBodyEdge";
import type { ISoftBodyCompliant } from "./ISoftBodyCompliant";

/** Bind a distance sweep to fixed edges and step-scaled compliance. */
export function prepareSoftBodyCompliantSweepSolve(
  edges: readonly (readonly ISoftBodyEdge[])[],
  compliance: readonly number[],
  dt: number,
): ISoftBodyCompliant["sweep"] {
  const scale: number = 1 / (dt * dt);
  const tildes: number[] = compliance.map(
    (compliance: number): number => compliance * scale,
  );
  return (
    moment: Pick<
      IAutoMovieSolveSoftBodyCompliantSweep.IProps,
      "predicted" | "inverseMass" | "lambda"
    >,
  ): void => {
    const { predicted, inverseMass, lambda }: typeof moment = moment;
    for (const [particle, around] of edges.entries())
      for (const { slot, other, rest, family } of around) {
        // Each edge once: from the particle with the lower index.
        if (other < particle) continue;
        const wi: number = inverseMass[particle];
        const wk: number = inverseMass[other];
        const tilde: number = tildes[family]!;
        if (wi + wk + tilde === 0) continue;
        const dx: number = predicted[particle * 3] - predicted[other * 3];
        const dy: number =
          predicted[particle * 3 + 1] - predicted[other * 3 + 1];
        const dz: number =
          predicted[particle * 3 + 2] - predicted[other * 3 + 2];
        const length: number = Math.sqrt(dx * dx + dy * dy + dz * dz);
        if (length === 0) continue;
        const delta: number =
          (-(length - rest) - tilde * lambda[slot]) / (wi + wk + tilde);
        lambda[slot] += delta;
        const nx: number = dx / length;
        const ny: number = dy / length;
        const nz: number = dz / length;
        predicted[particle * 3] += wi * delta * nx;
        predicted[particle * 3 + 1] += wi * delta * ny;
        predicted[particle * 3 + 2] += wi * delta * nz;
        predicted[other * 3] -= wk * delta * nx;
        predicted[other * 3 + 1] -= wk * delta * ny;
        predicted[other * 3 + 2] -= wk * delta * nz;
      }
  };
}
