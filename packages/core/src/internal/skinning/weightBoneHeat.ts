import type { IAutoMovieVector3 } from "@automovie/interface";

import { prepareSparseLdl } from "../garment-newton/prepareSparseLdl";
import { segmentShare } from "../segment-geometry/segmentShare";
import { add } from "../vectors/vector3/add";
import { addScaled } from "../vectors/vector3/addScaled";
import { cross } from "../vectors/vector3/cross";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { length } from "../vectors/vector3/length";
import { normalize } from "../vectors/vector3/normalize";
import { subtract } from "../vectors/vector3/subtract";

/**
 * Weigh a closed surface's vertices by the heat each bone gives them at
 * equilibrium.
 *
 * Solves `(H - L) w = H p` of Baran and Popović, "Automatic Rigging and
 * Animation of 3D Characters" (2007), section 4, for each bone, as
 * `AttachmentPrivate1` of their Pinocchio `14fe424b08`
 * (`Pinocchio/attachment.cpp`, LGPL, method only) discretizes it: `L` holds the
 * cotangents over the area round a vertex, `H` is one over the squared distance
 * to the nearest bone where that bone is seen, and `p` marks that bone. Bones
 * equally near within `NEAREST` share a vertex.
 *
 * A straight bone's nearest point is seen when `sees` finds no surface between
 * and the direction lies within 60 degrees of the vertex's mean face normal.
 *
 * @param vertices The surface's corners, metres, each stated once.
 * @param triangles Outward corner triples of positive area.
 * @param bones The two ends of each bone.
 * @param sees Whether the line from a vertex to a point stays inside.
 * @returns For each vertex, its weight on every bone, summing to one.
 * @throws {Error} If no vertex sees a bone.
 */
export function weightBoneHeat(
  vertices: readonly IAutoMovieVector3[],
  triangles: readonly number[],
  bones: readonly (readonly [IAutoMovieVector3, IAutoMovieVector3])[],
  sees: (from: IAutoMovieVector3, to: IAutoMovieVector3) => boolean,
): number[][] {
  const count: number = vertices.length;
  const columns: Map<number, number>[] = vertices.map(() => new Map());
  const areas: number[] = new Array<number>(count).fill(0);
  const normals: IAutoMovieVector3[] = vertices.map(() => ({
    x: 0,
    y: 0,
    z: 0,
  }));
  function put(i: number, j: number, value: number): void {
    const column: Map<number, number> = columns[Math.max(i, j)]!;
    const row: number = Math.min(i, j);
    column.set(row, (column.get(row) ?? 0) + value);
  }
  for (let t: number = 0; t < triangles.length; t += 3)
    for (let k: number = 0; k < 3; ++k) {
      const i: number = triangles[t + k]!;
      const a: number = triangles[t + ((k + 1) % 3)]!;
      const b: number = triangles[t + ((k + 2) % 3)]!;
      const u: IAutoMovieVector3 = subtract(vertices[a]!, vertices[i]!);
      const v: IAutoMovieVector3 = subtract(vertices[b]!, vertices[i]!);
      const normal: IAutoMovieVector3 = cross(u, v);
      const double: number = length(normal);
      // The cotangent at a corner couples the two ends of the opposite edge.
      const cotangent: number = dot(u, v) / double;
      put(a, b, -cotangent);
      put(a, a, cotangent);
      put(b, b, cotangent);
      areas[i]! += double;
      normals[i] = add(normals[i]!, normalize(normal));
    }

  const sides: Float64Array[] = bones.map(() => new Float64Array(count));
  for (const [i, vertex] of vertices.entries()) {
    const points: IAutoMovieVector3[] = bones.map(([from, to]) => {
      const span: IAutoMovieVector3 = subtract(to, from);
      return addScaled(
        from,
        span,
        segmentShare(dot(subtract(vertex, from), span), dot(span, span)),
      );
    });
    const distances: number[] = points.map((point): number =>
      distance(point, vertex),
    );
    const nearest: number = Math.min(...distances);
    const outward: IAutoMovieVector3 = normalize(normals[i]!);
    const seen: number[] = [...bones.keys()].filter(
      (j: number): boolean =>
        distances[j]! <= nearest * NEAREST &&
        dot(normalize(subtract(vertex, points[j]!)), outward) > CONE &&
        sees(vertex, points[j]!),
    );
    const heat: number =
      (seen.length * areas[i]!) / (CONTACT + nearest) ** 2;
    put(i, i, heat);
    for (const j of seen) sides[j]![i] = heat;
  }

  const ap: Int32Array = new Int32Array(count + 1);
  const ai: number[] = [];
  const ax: number[] = [];
  for (const [j, column] of columns.entries()) {
    for (const [row, value] of [...column].sort(([a], [b]) => a - b)) {
      ai.push(row);
      ax.push(value);
    }
    ap[j + 1] = ai.length;
  }
  const system = prepareSparseLdl(count, ap, Int32Array.from(ai));
  if (
    sides.every((side) => side.every((heat: number): boolean => heat === 0)) ||
    !system.factor(Float64Array.from(ax))
  )
    throw new Error("none of the parts it follows warms its surface");
  for (const side of sides) system.solve(side);
  return vertices.map((_, i: number): number[] => {
    const own: number[] = sides.map((side): number =>
      side[i]! > LEAST ? Math.min(1, side[i]!) : 0,
    );
    const sum: number = own.reduce((a, b) => a + b, 0);
    if (!(sum > 0))
      throw new Error("a point of its surface takes no heat from any part");
    return own.map((weight: number): number => weight / sum);
  });
}

/** Two bones are equally near within this ratio, as Pinocchio compares them. */
const NEAREST: number = 1.00001;

/** Cosine of the widest angle to the mean normal, its `vectorInCone`. */
const CONE: number = 0.5;

/** Metres added to a distance, so that a bone on the surface gives finite heat. */
const CONTACT: number = 1e-8;

/** The least weight Pinocchio keeps. */
const LEAST: number = 1e-8;
