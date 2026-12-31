import type {
  IAutoMovieResolvedRig,
  IAutoMovieRigMass,
} from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

/**
 * Kilograms of a body, by the masses that its rig states and by its solids where a link states
 * none.
 *
 * What its vessels hold does not count, because it changes with the pose. A loose part without a
 * stated mass does not count either.
 *
 * @param masses The masses of its links, where the request has weighed them already.
 */
export function massOfRig(
  { rig, mass }: Pick<IAutoMovieResolvedRig, "rig" | "mass">,
  masses?: readonly IAutoMovieRigMass[],
): number {
  return mass ??
    (masses ?? rig.links.map((link) => AutoMoviePhysicsImpact.weigh(link)))
      .reduce((sum, one) => sum + one.mass, 0);
}
