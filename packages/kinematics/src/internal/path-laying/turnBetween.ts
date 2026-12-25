import { AutoMovieGeometryMath } from "@automovie/geometry";

/** The angle in degrees between two attitudes whose four numbers need not have unit length. */
export function turnBetween(
  a: readonly number[],
  b: readonly number[],
): number {
  const size = (one: readonly number[]): number => Math.sqrt(
    one.reduce((sum, value) => sum + value * value, 0),
  );
  const [one, two] = [a, b].map((turn) =>
    turn.map((value) => value / size(turn)),
  );
  const side: number = one!.reduce((sum, value, c) => sum + value * two![c]!, 0) < 0
    ? -1
    : 1;
  // The length of the difference is exact for small turns, where the cosine is not.
  const half: number = size(one!.map((value, c) => value - side * two![c]!)) /
    2;
  return 4 *
    AutoMovieGeometryMath.degrees(AutoMovieGeometryMath.atan2(half, Math.sqrt(Math.max(0, 1 - half * half))));
}
