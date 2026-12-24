import type { IAutoMovieVector3 } from "@automovie/interface";

import { triangulateRegion } from "../planar-region/triangulateRegion";

export function planPieces(
  ring: IAutoMovieVector3[], holes: IAutoMovieVector3[][] = [], label: string = "plan",
): IAutoMovieVector3[][] {
  const project = (p: IAutoMovieVector3) => ({ x: p.x, y: p.z });
  const result = triangulateRegion(
    ring.map(project),
    holes.map((h) => h.map(project)),
    label,
  );
  if (!result.success)
    throw new RangeError(result.errors.map((e) => e.reason).join(", "));
  const { sourceIndices, triangles } = result.value;
  const input = [...ring, ...holes.flat()];
  const points = sourceIndices.map((i) => input[i]!);
  if (!holes.length && points.every((a, i) => {
    const b = points[(i + 1) % points.length]!;
    const c = points[(i + 2) % points.length]!;
    return (b.x - a.x) * (c.z - b.z) >= (b.z - a.z) * (c.x - b.x);
  })) return [points];
  const pieces: IAutoMovieVector3[][] = [];
  for (let i = 0; i < triangles.length; i += 3)
    pieces.push(triangles.slice(i, i + 3).map((j) => points[j]!));
  return pieces;
}
