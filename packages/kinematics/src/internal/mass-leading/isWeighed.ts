import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

/**
 * Whether a body weighs something, as `massOfRig` weighs it. The first link that does decides it.
 *
 * @param masses The masses of its links, where the request has weighed them already.
 */
export function isWeighed(
  { rig, mass }: Pick<IAutoMovieResolvedRig, "rig" | "mass">,
  masses?: readonly IAutoMovieRigMass[],
): boolean {
  if (mass !== null) return mass > 0;
  return masses === undefined
    ? rig.links.some((link) => AutoMoviePhysicsImpact.weigh(link).mass > 0)
    : masses.some((one) => one.mass > 0);
}
