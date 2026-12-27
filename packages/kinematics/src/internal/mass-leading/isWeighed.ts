import type { IAutoMovieResolvedRig } from "@automovie/interface";
import { AutoMoviePhysicsImpact } from "@automovie/physics";

/** Whether a body weighs something, as `massOfRig` weighs it. The first link that does decides it. */
export function isWeighed(
  { rig, mass }: Pick<IAutoMovieResolvedRig, "rig" | "mass">,
): boolean {
  return mass === null
    ? rig.links.some((link) => AutoMoviePhysicsImpact.weigh(link).mass > 0)
    : mass > 0;
}
