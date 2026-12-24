import type { IAutoMovieVector3 } from "@automovie/interface";

import { closestTriangleDistanceSquaredOracle } from "./closestTriangleDistanceSquaredOracle";

/**
 * Read a small solid without building its hull: every three corners whose
 * plane leaves all others on one side span a piece of its skin.
 *
 * `signed` is the distance from the skin, negative inside. `faces` counts the
 * different planes. The corners must be of the order of 1 and near the origin,
 * where rounding stays under 1e-12.
 */
export function convexSolidOracle(points: readonly IAutoMovieVector3[]): {
  readonly faces: number;
  readonly signed: (point: IAutoMovieVector3) => number;
} {
  const corners: number[][] = points.map((p: IAutoMovieVector3): number[] => [p.x, p.y, p.z]);
  const pieces: number[][][] = [];
  const planes: number[][] = [];
  for (let i: number = 0; i < corners.length; ++i)
    for (let j: number = i + 1; j < corners.length; ++j)
      for (let k: number = j + 1; k < corners.length; ++k) {
        const [a, b, c]: number[][] = [corners[i]!, corners[j]!, corners[k]!];
        const u: number[] = [0, 1, 2].map((n: number): number => b![n]! - a![n]!);
        const v: number[] = [0, 1, 2].map((n: number): number => c![n]! - a![n]!);
        const cross: number[] = [
          u[1]! * v[2]! - u[2]! * v[1]!,
          u[2]! * v[0]! - u[0]! * v[2]!,
          u[0]! * v[1]! - u[1]! * v[0]!,
        ];
        const size: number = Math.hypot(cross[0]!, cross[1]!, cross[2]!);
        const height = (p: readonly number[]): number =>
          (cross[0]! * (p[0]! - a![0]!) + cross[1]! * (p[1]! - a![1]!) + cross[2]! * (p[2]! - a![2]!)) / size;
        const heights: number[] = corners.map(height);
        const outward: number = Math.max(...heights) <= 1e-12 ? 1 : Math.min(...heights) >= -1e-12 ? -1 : 0;
        if (outward === 0) continue;
        pieces.push([a!, b!, c!]);
        const normal: number[] = cross.map((n: number): number => (outward * n) / size);
        const plane: number[] = [...normal, normal[0]! * a![0]! + normal[1]! * a![1]! + normal[2]! * a![2]!];
        if (!planes.some((other: number[]): boolean => other.every((n: number, m: number): boolean => Math.abs(n - plane[m]!) <= 1e-9)))
          planes.push(plane);
      }
  return {
    faces: planes.length,
    signed: ({ x, y, z }: IAutoMovieVector3): number => {
      const highest: number = Math.max(
        ...planes.map((p: number[]): number => p[0]! * x + p[1]! * y + p[2]! * z - p[3]!),
      );
      if (highest <= 0) return highest;
      return Math.sqrt(
        Math.min(
          ...pieces.map(([a, b, c]: number[][]): number =>
            closestTriangleDistanceSquaredOracle([x, y, z], a!, b!, c!),
          ),
        ),
      );
    },
  };
}
