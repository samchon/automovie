import { AutoMovieGeometryMath, AutoMovieGeometrySurfaceGroundOperations } from "@automovie/geometry";
import type {
  IAutoMovieEnvironmentGroundGeometry,
  IAutoMovieHeightRule,
} from "@automovie/interface";

/**
 * A box in the world around a ground that never moves.
 *
 * A plane is highest and lowest at a corner of its boundary, a field of heights between
 * its samples never leaves them, and noise keeps its amplitude. Around a bed the ground
 * climbs or falls away from the height of that bed until it meets the relief, so it
 * stays between the lowest and the highest of them all.
 */
export function boundGround(
  { rule, boundary }: IAutoMovieEnvironmentGroundGeometry,
): { readonly least: Float64Array; readonly most: Float64Array } {
  const [xs, zs] = [boundary.map(({ x }) => x), boundary.map(({ z }) => z)];
  const [low, high] = extent(heightsOf(rule, boundary));
  const [west, east] = extent(xs);
  const [north, south] = extent(zs);
  return {
    least: Float64Array.of(west, low, north),
    most: Float64Array.of(east, high, south),
  };
}

/** Heights between whose least and greatest one the ground stays. */
function heightsOf(
  rule: IAutoMovieHeightRule,
  boundary: readonly { readonly x: number; readonly z: number }[],
): readonly number[] {
  switch (rule.kind) {
    case "constant":
      return [rule.value];
    case "plane":
      return planeHeights(rule, boundary, false);
    case "heightfield":
      return rule.samples;
    case "graded": {
      const { relief, beds } = rule;
      return [
        ...reliefHeights(relief, boundary),
        ...beds.flatMap(({ height, polygon }) => planeHeights(height, polygon)),
      ];
    }
  }
}

function reliefHeights(
  relief: IAutoMovieHeightRule.IGraded["relief"],
  boundary: readonly { readonly x: number; readonly z: number }[],
): readonly number[] {
  if (relief.kind === "plane") return planeHeights(relief, boundary);
  if (relief.kind === "noise")
    return [relief.mean - relief.amplitude, relief.mean + relief.amplitude];
  const raw: number[] = [...planeHeights(relief.base, boundary)];
  for (const line of relief.lines ?? []) raw.push(...line.heights);
  if (relief.grid !== undefined) raw.push(...relief.grid.heights);
  if (relief.noise === undefined) return raw;
  const [low, high] = extent(raw);
  const spread: number = Math.SQRT2 * Math.abs(relief.noise.amplitude);
  return [low - spread, high + spread];
}

function planeHeights(
  height: IAutoMovieHeightRule.IPlane,
  corners: readonly { readonly x: number; readonly z: number }[],
  graded = true,
): readonly number[] {
  const read = AutoMovieGeometrySurfaceGroundOperations.prepareSurfaceGround({ height });
  const values = corners.map(({ x, z }) => read(x, z));
  // Graded relief and beds also evaluate the rounded products directly.
  // Enclose both readings when translation cancels against the slopes.
  if (graded) {
    const { originHeight, slopeX, slopeZ } = height;
    for (const { x, z } of corners) {
      const alongX = originHeight + slopeX * x;
      const alongZ = slopeZ * z;
      // Opposite overflows cancel to no height.
      if (AutoMovieGeometryMath.overflowsBinary64(alongX) && alongX === -alongZ) continue;
      values.push(alongX + alongZ);
    }
  }
  return values;
}

function extent(
  numbers: readonly number[],
): readonly [least: number, most: number] {
  return numbers.reduce<readonly [number, number]>(
    ([least, most], one) => [Math.min(least, one), Math.max(most, one)],
    [Infinity, -Infinity],
  );
}
