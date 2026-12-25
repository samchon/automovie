import type {
  AutoMovieVector2Tuple,
  IAutoMovieRigSurface,
} from "@automovie/interface";

/**
 * The outline of a surface in the plane of its site, x and z in turn, or `null` where it
 * covers nothing.
 *
 * A straight edge with a radius covers a strip as wide as both sides of it.
 */
export function outlineSurface(
  surface: IAutoMovieRigSurface,
): readonly AutoMovieVector2Tuple[] | null {
  if (surface.type === "patch")
    return surface.outline.map(({ x, z }) => [x, z]);
  if (
    surface.type !== "line" ||
    surface.points.length !== 2 ||
    surface.radius === 0
  )
    return null;
  const [a, b] = surface.points;
  const [dx, dz] = [b!.x - a!.x, b!.z - a!.z];
  const length: number = Math.sqrt(dx ** 2 + dz ** 2);
  if (length === 0) return null;
  const [sx, sz] = [
    (-dz * surface.radius) / length,
    (dx * surface.radius) / length,
  ];
  return [
    [a!.x + sx, a!.z + sz],
    [a!.x - sx, a!.z - sz],
    [b!.x - sx, b!.z - sz],
    [b!.x + sx, b!.z + sz],
  ];
}
