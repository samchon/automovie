import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";

/** Resolve a road-wheel steering angle at the wheel's lateral offset. */
export function ackermannCarRecipe(
  centre: number,
  wheelbase: number,
  side: number,
): number {
  const tangent: number = Math.tan(centre * AutoMovieArchetypeUnits.DEGREE);
  return (
    (Math.atan2(wheelbase * tangent, wheelbase - side * tangent) * 180) /
    Math.PI
  );
}
