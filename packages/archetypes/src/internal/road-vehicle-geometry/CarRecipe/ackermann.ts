import { AutoMovieArchetypeUnits } from "../../../core/AutoMovieArchetypeUnits";

export function ackermann(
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
