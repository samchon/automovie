import type {
  IAutoMoviePhysicalHullFaces,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IQuadraticEdge } from "../quadratic-program/IQuadraticEdge";
import * as V from "../vectors/vector3";
import { solveCoverHeat } from "./solveCoverHeat";

/**
 * How far each vertex of a cover follows each bone.
 *
 * Written from Baran and Popović 2007, "Automatic rigging and animation of 3D
 * characters", section 4, equation 1. A bone held at one gives heat to the
 * surface while the others are held at zero, and the temperature at rest is its
 * weight: `-Δw + Hw = Hp`. A vertex takes heat from its nearest bone alone, by
 * `H = 1 / d²` over the distance `d`, if the straight way to it runs inside the body, and
 * none otherwise. Of `k` bones equally near, each gives `1 / d²`.
 *
 * `Δ` is the cotangent Laplacian that the paper takes from Meyer et al. 2003.
 * Every row is multiplied by its vertex's area, which makes the system symmetric.
 * The area is a third of the triangles around, so that all of the surface counts once.
 *
 * @param hull The convex cover.
 * @param triangles Its faces as triples of `hull.vertices`.
 * @param bars Both ends of each bone.
 * @returns For each bone, the weight at each vertex. They add up to one.
 */
export function coverWeights(
  hull: IAutoMoviePhysicalHullFaces.IHull,
  triangles: readonly number[],
  bars: readonly [IAutoMovieVector3, IAutoMovieVector3][],
): Float64Array[] {
  const { vertices, faces, tolerance } = hull;
  const count: number = vertices.length;
  const areas: Float64Array = new Float64Array(count);
  const diagonal: Float64Array = new Float64Array(count);
  const edges: Map<number, IQuadraticEdge> = new Map();
  for (let i: number = 0; i < triangles.length; i += 3)
    for (let k: number = 0; k < 3; ++k) {
      // The angle at one corner weighs the edge across from it.
      const corner: number = triangles[i + k]!;
      const a: number = triangles[i + (k + 1) % 3]!;
      const b: number = triangles[i + (k + 2) % 3]!;
      const toA: IAutoMovieVector3 = V.subtract(
        vertices[a]!,
        vertices[corner]!,
      );
      const toB: IAutoMovieVector3 = V.subtract(
        vertices[b]!,
        vertices[corner]!,
      );
      const twice: number = V.length(V.cross(toA, toB));
      // A triangle without area carries no heat.
      if (!twice) continue;
      areas[corner]! += twice / 6;
      const flow: number = V.dot(toA, toB) / twice / 2;
      diagonal[a]! += flow;
      diagonal[b]! += flow;
      const row: number = Math.min(a, b);
      const column: number = Math.max(a, b);
      const edge = edges.get(row * count + column);
      if (edge) edge.value -= flow;
      else edges.set(row * count + column, { row, column, value: -flow });
    }

  const loads: Float64Array[] = bars.map(() => new Float64Array(count));
  let heated: boolean = false;
  for (const [i, vertex] of vertices.entries()) {
    const nearest: IAutoMovieVector3[] = bars.map(([from, to]) => {
      const along: IAutoMovieVector3 = V.subtract(to, from);
      const share: number = V.dot(V.subtract(vertex, from), along) / V.dot(along, along);
      return V.add(from, V.scale(along, Math.min(1, Math.max(0, share))));
    });
    const distances: number[] = nearest.map((point) =>
      V.distance(vertex, point),
    );
    const least: number = Math.min(...distances);
    for (const [j, point] of nearest.entries()) {
      // The hull places its own points no finer than its tolerance.
      if (distances[j]! > least + tolerance) continue;
      // The body is convex, so the way runs inside it if both ends lie in it.
      if (
        faces.some(({ normal, offset }) => V.dot(normal, point) > offset + tolerance)
      )
        continue;
      const heat: number = areas[i]! / Math.max(least, tolerance) ** 2;
      loads[j]![i] = heat;
      diagonal[i]! += heat;
      heated ||= heat > 0;
    }
  }
  if (!heated)
    throw new RangeError("No bone of the cover is visible from its surface");

  const weights: Float64Array[] = solveCoverHeat(
    diagonal,
    [...edges.values()],
    loads,
  );
  // Two flat triangles whose angles across their edge exceed a half turn can carry a
  // share slightly past its ends. A weight has none there.
  for (let i: number = 0; i < count; ++i) {
    const shares: number[] = weights.map((weight) => Math.max(0, weight[i]!));
    const sum: number = shares.reduce((a, b) => a + b, 0);
    for (const [j, weight] of weights.entries()) weight[i] = shares[j]! / sum;
  }
  return weights;
}
