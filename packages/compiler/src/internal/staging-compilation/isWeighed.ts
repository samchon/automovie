import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMoviePhysicsMassAssuming } from "@automovie/physics";

/**
 * Whether a body weighs something, by the masses that its rig states and by its solids where it
 * states none.
 */
export function isWeighed(
  { rig, mass }: Pick<IAutoMovieResolvedRig, "rig" | "mass">,
): boolean {
  if (mass !== null) return mass > 0;
  return rig.links.some(
    (link) => (link.mass ?? AutoMoviePhysicsMassAssuming.assume({ solids: link.solids })).mass > 0,
  );
}
