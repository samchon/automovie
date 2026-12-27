import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuadraticRow,
} from "@automovie/interface";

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
 * @param form For a triangulated net, the least signed mean ratio around the
 *   vertex. Untangle against the three normals of each face first. Once all
 *   face outward, improve the ratio itself. A contour polygon has no chosen
 *   diagonal yet and uses the vertex normal and side distances alone.
 * @returns Null when the program has no full solution.
 * @reference [Freitag and Plassmann 2000](https://doi.org/10.1002/1097-0207(20000910/20)49:1/2%3C109::AID-NME925%3E3.0.CO;2-U): local untangling of a mesh by a linear program. It takes areas where this takes distances.
 */
export function findWidestLoftStep({ positions, normals, vertex, sides, form }: {
  readonly positions: ArrayLike<number>;
  readonly normals: ArrayLike<number>;
  readonly vertex: number;
  readonly sides: readonly (readonly [number, number])[];
  readonly form?: number;
}): AutoMovieVector3Tuple | null {
  const normal: number[] = [
    normals[3 * vertex]!,
    normals[3 * vertex + 1]!,
    normals[3 * vertex + 2]!,
  ];
  const fromVertex = (id: number): number[] =>
    [0, 1, 2].map((a) => positions[3 * id + a]! - positions[3 * vertex + a]!);
  const rows: IAutoMovieQuadraticRow[] = [
    { indices: [0, 1, 2], weights: normal, lower: 0, upper: 0 },
  ];
  // For step p the projected double area A is linear, and the sum of
  // squared edge lengths is D(p) = D(0) - 2 (from + to)·p + 2 |p|².
  // Improve A / D past q by maximising the least A - q D. Every row
  // shares the quadratic term, so one diagonal penalty suffices.
  const q = Math.max(0, form ?? 0) / (2 * Math.sqrt(3));
  let reach: number = 0;
  for (const side of sides) {
    const [from, to] = side.map(fromVertex) as [number[], number[]];
    for (const [x, y, z] of [from, to] as AutoMovieVector3Tuple[])
      reach =
      Math.max(reach, hypotBinary64(x, y, z));
    // With the normals frozen, the signed area at p is
    // (p - from) dot (outward cross (to - from)). The vertex's own
    // normal still defines the tangent plane in which p can move.
    // For a sound face rateLoftFace uses the full area. Project onto
    // its current unit face normal: this lower bound agrees at p = 0.
    // A shading normal would already discount a tilted face at rest.
    const outward = q > 0
      ? [
          from[1]! * to[2]! - from[2]! * to[1]!,
          from[2]! * to[0]! - from[0]! * to[2]!,
          from[0]! * to[1]! - from[1]! * to[0]!,
        ]
      : form !== undefined
        ? normal.map(
            (n, i) => n + normals[3 * side[0] + i]! + normals[3 * side[1] + i]!,
          )
        : normal;
    // Normalize before multiplying by an edge. A cubic intermediate
    // could overflow even when every area and squared length fits.
    const area = q > 0
      ? hypotBinary64(outward[0]!, outward[1]!, outward[2]!)
      : 0;
    if (q > 0) {
      if (area === 0) continue;
      for (let a = 0; a < 3; ++a) outward[a]! /= area;
    }
    const inward: number[] = [0, 1, 2].map((a) => {
      const [b, c]: [number, number] = [(a + 1) % 3, (a + 2) % 3];
      return outward[b]! * (to[c]! - from[c]!) - outward[c]! * (to[b]! - from[b]!);
    });
    const size = q > 0 ? 1 : hypotBinary64(inward[0]!, inward[1]!, inward[2]!);
    if (size === 0) continue;
    const weights = q > 0 ? inward : inward.map((v) => v / size);
    let lower = q > 0
      ? -area
      : inward.reduce((sum, v, a) => sum + v * from[a]!, 0) / size;
    if (q > 0) for (let a = 0; a < 3; ++a) {
      const u = from[a]!, v = to[a]!, edge = v - u;
      weights[a]! += 2 * q * (u + v);
      lower += q * (u * u + v * v + edge * edge);
    }
    rows.push({
      indices: [0, 1, 2, 3],
      weights: [...weights, -1],
      lower,
      upper: null,
    });
  }
  // An open rim bounds the distance on some sides only. No vertex goes farther than its farthest neighbor.
  for (let a: number = 0; a < 3; ++a)
    rows.push({ indices: [a], weights: [1], lower: -reach, upper: reach });
  const { status, primal } = AutoMovieGeometryMath.solveQuadraticProgram({
    diagonal: [4 * q, 4 * q, 4 * q, 0],
    linear: [0, 0, 0, -1],
    rows,
  });
  return status === 1 ? [primal[0]!, primal[1]!, primal[2]!] : null;
}
