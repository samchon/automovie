import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

/**
 * Kilograms of a body, by the masses that its rig states and by its solids where a link states
 * none.
 *
 * What its vessels hold does not count, because it changes with the pose. A loose part without a
 * stated mass does not count either.
 */
export function massOfRig(
  { rig, mass }: Pick<IAutoMovieResolvedRig, "rig" | "mass">,
): number {
  return mass ??
    rig.links.reduce((sum, link) => sum + AutoMoviePhysicsImpact.weigh(link).mass, 0);
}
