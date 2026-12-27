import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import type { ISurfaceSample } from "./ISurfaceSample";

/**
 * Test points of the named triangles: the centres of equal parts whose sides
 * are at most `spacing` long. A triangle without area has none.
 */
export function sampleSurface(
  positions: ArrayLike<number>,
  indices: ArrayLike<number>,
  triangles: Iterable<number>,
  spacing: number,
): ISurfaceSample[] {
  const samples: ISurfaceSample[] = [];
  for (const triangle of triangles) {
    const [a, b, c]: AutoMovieVector3Tuple[] = [0, 1, 2].map(
      (corner: number): AutoMovieVector3Tuple => {
        const at: number = 3 * indices[3 * triangle + corner]!;
        return [positions[at]!, positions[at + 1]!, positions[at + 2]!];
      },
    );
    const u: AutoMovieVector3Tuple = [
      b![0] - a![0],
      b![1] - a![1],
      b![2] - a![2],
    ];
    const v: AutoMovieVector3Tuple = [
      c![0] - a![0],
      c![1] - a![1],
      c![2] - a![2],
    ];
    const cross: AutoMovieVector3Tuple = [
      u[1] * v[2] - u[2] * v[1],
      u[2] * v[0] - u[0] * v[2],
      u[0] * v[1] - u[1] * v[0],
    ];
    const doubled: number = hypotBinary64(...cross);
    if (doubled === 0) continue;
    const normal: AutoMovieVector3Tuple = [
      cross[0] / doubled,
      cross[1] / doubled,
      cross[2] / doubled,
    ];
    const longest: number = Math.max(
      hypotBinary64(...u),
      hypotBinary64(...v),
      hypotBinary64(u[0] - v[0], u[1] - v[1], u[2] - v[2]),
    );
    const parts: number = Math.max(1, Math.ceil(longest / spacing));
    const area: number = doubled / 2 / (parts * parts);
    const put = (s: number, t: number): void => {
      samples.push({
        triangle,
        normal,
        area,
        point: [
          a![0] + (u[0] * s + v[0] * t) / parts,
          a![1] + (u[1] * s + v[1] * t) / parts,
          a![2] + (u[2] * s + v[2] * t) / parts,
        ],
      });
    };
    for (let i: number = 0; i < parts; ++i)
      for (let j: number = 0; i + j < parts; ++j) {
        put(i + 1 / 3, j + 1 / 3);
        if (i + j + 1 < parts) put(i + 2 / 3, j + 2 / 3);
      }
  }
  return samples;
}
