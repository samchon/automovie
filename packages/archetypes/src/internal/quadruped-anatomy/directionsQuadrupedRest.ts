import type { AutoMovieArchetypeQuadrupedRestPlan } from "../../animals/AutoMovieArchetypeQuadrupedRestPlan";

/**
 * Copy degree carriage as radians in a single-turn chart; terminal bars point
 * down.
 */
export function directionsQuadrupedRest(
  value: AutoMovieArchetypeQuadrupedRestPlan.IFoldedDirections,
): readonly [number, number] {
  const a: number = value.thirdDegrees;
  const b: number = value.fourthDegrees;
  if (Math.abs(a) > 180 || Math.abs(b) >= 90)
    throw new RangeError(
      "Rest distal directions require |third| <= 180 and |fourth| < 90 degrees",
    );
  return [(a * Math.PI) / 180, (b * Math.PI) / 180];
}
