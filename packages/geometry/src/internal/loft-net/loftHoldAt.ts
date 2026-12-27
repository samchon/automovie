import type { ILoftPlace } from "./ILoftPlace";
import type { ILoftStand } from "./ILoftStand";

/** Interpolate the material share on the same triangle as the projection. */
export function loftHoldAt(
  { part: { holds } }: ILoftStand, { shares, vertices }: ILoftPlace, saved: number = 1,
): number {
  return holds
    ? shares.reduce((sum, share, i) => sum + share * holds[vertices[i]!]!, 0)
    : saved;
}
