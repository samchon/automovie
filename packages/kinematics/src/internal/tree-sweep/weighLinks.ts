import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";

import type { StagedFinding } from "../staged-answers/StagedFinding";

/**
 * Return empty link-mass placeholders without volume-based mass assumption in Kinematics.
 */
export function weighLinks(
  { links }: IAutoMovieResolvedRig,
): { readonly masses: readonly IAutoMovieRigMass[]; readonly findings: readonly StagedFinding[] } {
  const zero = { x: 0, y: 0, z: 0 };
  return {
    masses: links.map(() => ({ mass: 0, centre: zero, moments: zero, products: zero })),
    findings: [],
  };
}
