import type { AutoMovieVector3Tuple, IAutoMovieQuadraticRow } from "@automovie/interface";

import { AutoMovieGeometryMath } from "../../math/algebra/AutoMovieGeometryMath";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Step within the tangent plane of a vertex to the place that lies farthest
 * inside the sides across from it.
 *
 * All faces around the vertex face the surface where it lies inside every side.
 * The mean of its neighbors need not lie there when the rim around them bends
 * inward, as a crease does. The distance to each side is linear in the step, so
 * the largest least distance is a linear program. Where no place lies inside
 * all sides, the step goes where the worst side is missed by the least.
 *
 * @param sides Two vertices each, in the turning of their face, so the inside
 *   lies to the left as seen from outside of the surface.
 * @returns Null when the program has no full solution.
 * @reference [Freitag and Plassmann 2000](https://doi.org/10.1002/1097-0207(20000910/20)49:1/2%3C109::AID-NME925%3E3.0.CO;2-U): local untangling of a mesh by a linear program. It takes areas where this takes distances.
 */
export function findWidestLoftStep({ positions, normals, vertex, sides }: {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly vertex: number;
  readonly sides: readonly (readonly [number, number])[];
}): AutoMovieVector3Tuple | null {
  const normal: number[] = [normals[3 * vertex]!, normals[3 * vertex + 1]!, normals[3 * vertex + 2]!];
  const fromVertex = (id: number): number[] =>
    [0, 1, 2].map((a) => positions[3 * id + a]! - positions[3 * vertex + a]!);
  const rows: IAutoMovieQuadraticRow[] = [{ indices: [0, 1, 2], weights: normal, lower: 0, upper: 0 }];
  let reach: number = 0;
  for (const side of sides) {
    const [from, to] = side.map(fromVertex) as [number[], number[]];
    for (const [x, y, z] of [from, to] as AutoMovieVector3Tuple[]) reach = Math.max(reach, hypotBinary64(x, y, z));
    const inward: number[] = [0, 1, 2].map((a) => {
      const [b, c]: [number, number] = [(a + 1) % 3, (a + 2) % 3];
      return normal[b]! * (to[c]! - from[c]!) - normal[c]! * (to[b]! - from[b]!);
    });
    const size: number = hypotBinary64(inward[0]!, inward[1]!, inward[2]!);
    if (size === 0) continue;
    rows.push({
      indices: [0, 1, 2, 3],
      weights: [...inward.map((v) => v / size), -1],
      lower: inward.reduce((sum, v, a) => sum + v * from[a]!, 0) / size,
      upper: null,
    });
  }
  // An open rim bounds the distance on some sides only. No vertex goes farther than its farthest neighbor.
  for (let a: number = 0; a < 3; ++a) rows.push({ indices: [a], weights: [1], lower: -reach, upper: reach });
  const { status, primal } = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: [0, 0, 0, 0],
    linear: [0, 0, 0, -1],
    rows,
  });
  return status === 1 ? [primal[0]!, primal[1]!, primal[2]!] : null;
}
