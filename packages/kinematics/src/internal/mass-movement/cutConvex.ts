import {
  AutoMovieGeometryPlanarAreaOperations as Areas,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

/** Give an outline in the plane as it is when it has no hollow, and else as triangles. */
export function cutConvex(
  outline: readonly { readonly x: number; readonly z: number }[],
): readonly (readonly Vector[])[] {
  const ring: readonly Vector[] = outline.map(({ x, z }) => ({ x, y: 0, z }));
  const bends: readonly number[] = ring.map((corner, index) => {
    const before: Vector = V.subtract(corner, ring.at(index - 1)!);
    const behind: Vector = V.subtract(ring[(index + 1) % ring.length]!, corner);
    return before.x * behind.z - before.z * behind.x;
  });
  if (bends.every((bend) => bend >= 0) || bends.every((bend) => bend <= 0))
    return [ring];
  const cut = Areas.triangulateRegion(
    ring.map(({ x, z }) => ({ x, y: z })),
    [],
    "outline",
  );
  if (!cut.success) return [ring];
  const { points, triangles } = cut.value;
  return Array.from({ length: triangles.length / 3 }, (_, index) =>
    triangles.slice(3 * index, 3 * index + 3).map((corner) => ({
      x: points[corner]!.x,
      y: 0,
      z: points[corner]!.y,
    })),
  );
}
