import type {
  ISoftBodyDomainOrCloth,
} from "../soft-body-lattice/ISoftBodyDomainOrCloth";

/** Admit an absolute fixed step before starting its solve. */
export function validateSoftBodyStep(
  domain: ISoftBodyDomainOrCloth,
  step: number,
): void {
  const ticks: number = Math.floor(step);
  if (ticks < 0 || ticks !== step)
    throw new Error(
      `soft body "${domain.id}" cannot be seeked to step ${step}: an absolute step must be a non-negative integer`,
    );
  if (ticks > domain.solver.maxSteps)
    throw new Error(
      `soft body "${domain.id}" cannot be seeked to step ${step}: the declared budget stops at ${domain.solver.maxSteps}`,
    );
}
