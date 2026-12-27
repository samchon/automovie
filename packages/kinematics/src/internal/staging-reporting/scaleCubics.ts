import { AutoMovieGeometryMath } from "@automovie/geometry";

/**
 * Change the time variable to a fraction of the piece and divide all rows
 * by one power of two. This preserves signs, relative sizes and stationary
 * points while keeping products of three cubics in range.
 */
export function scaleCubics(
  rows: readonly Float64Array[],
  seconds: number,
): readonly Float64Array[] {
  let largest = 0;
  const scaled = rows.map((row) =>
    row.map((value, power) => {
      for (let i = 0; i < power; ++i) value *= seconds;
      largest = Math.max(largest, Math.abs(value));
      return value;
    }),
  );
  if (largest === 0) return scaled;
  const { exponent } = AutoMovieGeometryMath.decomposeFiniteBinary64(largest);
  const size = AutoMovieGeometryMath.pow(2, exponent + 52);
  for (const row of scaled)
    for (let i = 0; i < row.length; ++i) row[i] = row[i]! / size;
  return scaled;
}
