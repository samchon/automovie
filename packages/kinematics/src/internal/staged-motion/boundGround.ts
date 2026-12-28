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
      return planeHeights(rule, boundary);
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
  { originHeight, slopeX, slopeZ }: IAutoMovieHeightRule.IPlane,
  corners: readonly { readonly x: number; readonly z: number }[],
): readonly number[] {
  return corners.map(({ x, z }) => originHeight + slopeX * x + slopeZ * z);
}

function extent(
  numbers: readonly number[],
): readonly [least: number, most: number] {
  return numbers.reduce<readonly [number, number]>(
    ([least, most], one) => [Math.min(least, one), Math.max(most, one)],
    [Infinity, -Infinity],
  );
}
