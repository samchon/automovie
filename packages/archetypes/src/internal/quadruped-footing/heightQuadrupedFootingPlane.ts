import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/domestic/AutoMovieArchetypeQuadrupedFooting";

/**
 * The plane's height above a horizontal point, metres.
 */
export function heightQuadrupedFootingPlane(
  plane: Pick<AutoMovieArchetypeQuadrupedFooting.IPlane, "origin" | "slope">,
  x: number,
  z: number,
): number {
  return (
    plane.origin.y +
    (x - plane.origin.x) * plane.slope.x +
    (z - plane.origin.z) * plane.slope.z
  );
}
