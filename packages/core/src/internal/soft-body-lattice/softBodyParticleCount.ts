import type { ISoftBodyDomainOrCloth } from "./ISoftBodyDomainOrCloth";

/** Number of indexed or row-major physical particles. */
export function softBodyParticleCount(domain: ISoftBodyDomainOrCloth): number {
  return "lattice" in domain
    ? domain.lattice.columns * domain.lattice.rows
    : domain.mass.length;
}
