import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { AutoMovieGeometrySolidVector } from "../../geometry/solid/AutoMovieGeometrySolidVector";
import type { ILoftFacing } from "./ILoftFacing";
import type { ILoftSolidSketch } from "./ILoftSolidSketch";

/** Measure the normal and the greatest curvature of a loft at every point of its sketches. */
export function measureLoftFacing(
  { rows, start, end }: ILoftSolidSketch,
): ILoftFacing[][] {
  const [n, m]: [number, number] = [rows.length, rows[0]!.length];
  const beside = (r: number, j: number): AutoMovieVector3Tuple =>
    start && r < 0
      ? start
      : end && r >= n
        ? end
        : rows[(r + n) % n]![(j + m) % m]!;
  const normals: AutoMovieVector3Tuple[][] = rows.map((row, r) => row.map((
    _,
    j,
  ) => AutoMovieGeometrySolidVector.unit(AutoMovieGeometrySolidVector.cross(
    AutoMovieGeometrySolidVector.sub(beside(r, j + 1), beside(r, j - 1)), AutoMovieGeometrySolidVector.sub(beside(r + 1, j), beside(r - 1, j)),
  )) ?? [0, 0, 0]));
  return rows.map((row, r) =>
    row.map((point, j) => {
      let curvature: number = 0;
      for (
        const [s, k] of
        [[r, j - 1], [r, j + 1], [r - 1, j], [r + 1, j]] as const
      ) {
        if (start && end && (s < 0 || s >= n)) continue;
        const far: number = AutoMovieGeometrySolidVector.distance(point, beside(s, k));
        const turn: number = AutoMovieGeometrySolidVector.distance(
          normals[r]![j]!,
          normals[(s + n) % n]![(k + m) % m]!,
        );
        if (far > 0) curvature = Math.max(curvature, turn / far);
      }
      return { normal: normals[r]![j]!, curvature };
    }),
  );
}
