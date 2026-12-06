import type { IAutoMovieVector3 } from "@automovie/interface";
import { prepareConvexHull2D } from "../convex-hull/hullQueries";
import {
  add,
  length as lengthVector3,
  scale,
  subtract,
} from "../vectors/vector3";
import type { IPhysicalStanceSupportShrinkLine } from "./IPhysicalStanceSupportShrinkLine";
import { preparePhysicalBalanceNearest } from "../physical-balance/preparePhysicalBalanceNearest";

export function preparePhysicalStanceSupportShrink(
  margin: number,
): (polygon: readonly IAutoMovieVector3[]) => IAutoMovieVector3[] {
  const hullOf: (
    points: readonly IAutoMovieVector3[],
  ) => IAutoMovieVector3[] = prepareConvexHull2D();
  return (polygon: readonly IAutoMovieVector3[]): IAutoMovieVector3[] => {
    if (polygon.length < 3 || margin <= 0)
    return polygon.map((p) => ({ ...p }));
    const mean: IAutoMovieVector3 = scale(
      polygon.reduce(
        (sum: IAutoMovieVector3, p: IAutoMovieVector3) =>
          add(sum, p),
        { x: 0, y: 0, z: 0 },
      ),
      1 / polygon.length,
    );
    const lines: IPhysicalStanceSupportShrinkLine[] = polygon.map(
    (a: IAutoMovieVector3, i: number) => {
      const b: IAutoMovieVector3 = polygon[(i + 1) % polygon.length]!;
      const direction: IAutoMovieVector3 = {
        x: b.x - a.x,
        y: 0,
        z: b.z - a.z,
      };
      const length: number = Math.hypot(direction.x, direction.z) || 1;
      let normal: IAutoMovieVector3 = {
        x: -direction.z / length,
        y: 0,
        z: direction.x / length,
      };
      if ((mean.x - a.x) * normal.x + (mean.z - a.z) * normal.z < 0)
        normal = scale(normal, -1);
      return {
        point: add(
          a,
          scale(normal, margin),
        ),
        direction,
      };
    },
  );
    const out: IAutoMovieVector3[] = [];
    for (let i: number = 0; i < lines.length; i++) {
      const p: (typeof lines)[number] =
      lines[(i + lines.length - 1) % lines.length]!;
      const q: (typeof lines)[number] = lines[i]!;
      const cross: number =
      p.direction.x * q.direction.z - p.direction.z * q.direction.x;
      if (Math.abs(cross) < 1e-12) {
        out.push({ ...q.point });
        continue;
      }
      const t: number =
      ((q.point.x - p.point.x) * q.direction.z -
        (q.point.z - p.point.z) * q.direction.x) /
      cross;
      out.push({
        x: p.point.x + p.direction.x * t,
        y: mean.y,
        z: p.point.z + p.direction.z * t,
      });
    }
  // Collapsed: an inner point lies outside the original's centroid side.
    const hull: IAutoMovieVector3[] = hullOf(out);
    const nearest: (point: IAutoMovieVector3) => IAutoMovieVector3 =
    preparePhysicalBalanceNearest(polygon);
    const inside: boolean = hull.every(
    (point: IAutoMovieVector3) =>
      lengthVector3(
        subtract(nearest(point), point),
      ) < 1e-9,
  );
    return inside && hull.length >= 3 ? hull : [{ ...mean }];
  };
}
