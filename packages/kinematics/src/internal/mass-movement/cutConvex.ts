import {
  AutoMovieGeometryPlanarAreaOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

/** Give an outline in the plane as it is when it has no hollow, and else as triangles. */
export function cutConvex(
  outline: readonly { readonly x: number; readonly z: number }[],
): readonly (readonly IAutoMovieVector3[])[] {
  const ring: readonly IAutoMovieVector3[] = outline.map(({ x, z }) => ({ x, y: 0, z }));
  const bends: readonly number[] = ring.map((corner, index) => {
    const before: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(corner, ring.at(index - 1)!);
    const behind: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(ring[(index + 1) % ring.length]!, corner);
    return before.x * behind.z - before.z * behind.x;
  });
  if (bends.every((bend) => bend >= 0) || bends.every((bend) => bend <= 0))
    return [ring];
  const cut = AutoMovieGeometryPlanarAreaOperations.triangulateRegion(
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
