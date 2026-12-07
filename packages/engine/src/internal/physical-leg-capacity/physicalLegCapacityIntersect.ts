import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import { add, scale } from "../vectors/vector3";

export function physicalLegCapacityIntersect(
  first: readonly IAutoMovieVector3[],
  second: readonly IAutoMovieVector3[],
): IAutoMovieVector3[] {
  if (second.length < 3) return [...first];
  const hullOf: (points: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] =
    prepareConvexHull2D();
  const middle: IAutoMovieVector3 = scale(
    second.reduce(
      (sum: IAutoMovieVector3, p: IAutoMovieVector3): IAutoMovieVector3 =>
        add(sum, p),
      { x: 0, y: 0, z: 0 },
    ),
    1 / second.length,
  );
  let out: IAutoMovieVector3[] = [...first];
  second.forEach((a: IAutoMovieVector3, k: number): void => {
    const b: IAutoMovieVector3 = second[(k + 1) % second.length]!;
    let normal: IAutoMovieVector3 = { x: -(b.z - a.z), y: 0, z: b.x - a.x };
    if ((middle.x - a.x) * normal.x + (middle.z - a.z) * normal.z < 0)
      normal = { x: -normal.x, y: 0, z: -normal.z };
    function side(q: IAutoMovieVector3): number {
      return (q.x - a.x) * normal.x + (q.z - a.z) * normal.z;
    }
    const kept: IAutoMovieVector3[] = [];
    out.forEach((p: IAutoMovieVector3, i: number): void => {
      const q: IAutoMovieVector3 = out[(i + 1) % out.length]!;
      const sp: number = side(p);
      const sq: number = side(q);
      if (sp >= 0) kept.push({ ...p });
      if (sp >= 0 !== sq >= 0) {
        const t: number = sp / (sp - sq);
        kept.push({
          x: p.x + (q.x - p.x) * t,
          y: p.y,
          z: p.z + (q.z - p.z) * t,
        });
      }
    });
    out = kept.length >= 3 ? hullOf(kept) : kept;
  });
  return out;
}
