import {
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryResultOperations,
  AutoMovieGeometrySegmentGeometryOperations,
  AutoMovieGeometryTriangleGeometryOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentWearerRows } from "../garment-wearer/garmentWearerRows";
import type { IGarmentBind } from "./IGarmentBind";
import { bindGarmentPoint } from "./bindGarmentPoint";
import type { GarmentFollow } from "./GarmentFollow";

const { refuseGeometry } = AutoMovieGeometryResultOperations;
const { buildMeshQueryHierarchy, boundMeshQueryPoint } = AutoMovieGeometryMeshQueryHierarchyOperations;
const { segmentShare } = AutoMovieGeometrySegmentGeometryOperations;
const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

type Vector = readonly [number, number, number];
interface ITriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly rows: Vector;
}

/**
 * Bind points to a neutral skin, so that they keep their place on it and their
 * distance from it in every pose.
 *
 * Blender 93044e114a, `modifiers/intern/MOD_surfacedeform.cc`,
 * `buildAdjacencyMap`, `nearestVert`, `bindVert` and `deformVert`: take the
 * faces around the nearer end of the nearest edge of the nearest face, and
 * carry the point with each face's corners and current normal.
 *
 * @returns The binding of `XYZ` triples in metres, or why the skin cannot
 *   carry them.
 */
export function prepareGarmentFollow(
  wearer: IAutoMovieGarmentWearer,
): IAutoMovieResult<
  (points: ArrayLike<number>) => IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
  const { positions, indices, accepts } = wearer;
  const count: number = positions.length / 3;
  const shared: Uint32Array | undefined = garmentWearerRows(wearer, accepts);
  const row = (vertex: number): number => shared?.[vertex] ?? vertex;
  const around: Map<number, Vector[]> = new Map();
  const sides: Map<number, number> = new Map();
  const triangles: ITriangle[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [row(indices[i]!), row(indices[i + 1]!), row(indices[i + 2]!)];
    if (a === b || b === c || c === a) continue;
    if (accepts && !(accepts(a) && accepts(b) && accepts(c))) continue;
    for (const rows of [[a, b, c], [b, c, a], [c, a, b]] as const) {
      const fan: Vector[] | undefined = around.get(rows[0]);
      if (fan) fan.push(rows);
      else around.set(rows[0], [rows]);
      const side: number = Math.min(rows[0], rows[1]) * count + Math.max(rows[0], rows[1]);
      const faces: number = (sides.get(side) ?? 0) + 1;
      if (faces > 2)
        return refuseGeometry("mesh", "More than two faces of the skin share an edge.",
          { path: "wearer.indices", value: i / 3 });
      sides.set(side, faces);
    }
    const low: number[] = [0, 1, 2].map((axis) => Math.min(
      positions[3 * a + axis]!, positions[3 * b + axis]!, positions[3 * c + axis]!));
    const high: number[] = [0, 1, 2].map((axis) => Math.max(
      positions[3 * a + axis]!, positions[3 * b + axis]!, positions[3 * c + axis]!));
    triangles.push({
      rows: [a, b, c], low, high, centre: low.map((value, axis) => (value + high[axis]!) / 2),
    });
  }
  if (!triangles.length)
    return refuseGeometry("mesh", "The skin has no face that may carry cloth.", { path: "wearer.indices" });
  const root: IAutoMovieMeshQueryHierarchy<ITriangle> = buildMeshQueryHierarchy(triangles);
  return { success: true, value: bind };

  function bind(
    points: ArrayLike<number>,
  ): IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null> {
    const binds: (readonly IGarmentBind[])[] = [];
    for (let i: number = 0; i < points.length; i += 3) {
      const point: Vector = [points[i]!, points[i + 1]!, points[i + 2]!];
      const nearest: number = findNearestRow(positions, findNearestFace(root, positions, point), point);
      const bound: IGarmentBind[] | null = bindGarmentPoint(positions, point, around.get(nearest)!);
      if (!bound)
        return refuseGeometry("mesh", "A face of the skin below the cloth is degenerate.",
          { path: "wearer.positions", value: nearest });
      binds.push(bound);
    }
    return { success: true, value: (skin, out) => followGarment(binds, skin, out) };
  }
}

/** Find the face nearest to a point. */
function findNearestFace(
  root: IAutoMovieMeshQueryHierarchy<ITriangle>,
  positions: ArrayLike<number>,
  point: Vector,
): Vector {
  const weights: Float64Array = new Float64Array(3);
  let found: Vector | null = null;
  let least: number = Infinity;
  visit(root, boundMeshQueryPoint(root, point));
  return found!;

  function visit(node: IAutoMovieMeshQueryHierarchy<ITriangle>, bound: number): void {
    if (bound >= least) return;
    if (node.type === "branch") {
      const left: number = boundMeshQueryPoint(node.left, point);
      const right: number = boundMeshQueryPoint(node.right, point);
      if (left <= right) {
        visit(node.left, left);
        visit(node.right, right);
      } else {
        visit(node.right, right);
        visit(node.left, left);
      }
      return;
    }
    for (const { rows, low, high } of node.triangles) {
      if (boundMeshQueryPoint({ low, high }, point, least) >= least) continue;
      const [a, b, c] = [3 * rows[0], 3 * rows[1], 3 * rows[2]];
      const distance: number = closestPointOnTriangle(
        ...point,
        positions[a]!, positions[a + 1]!, positions[a + 2]!,
        positions[b]!, positions[b + 1]!, positions[b + 2]!,
        positions[c]!, positions[c + 1]!, positions[c + 2]!,
        weights,
      );
      if (distance < least) [least, found] = [distance, rows];
    }
  }
}

/** Find the nearer end of the face's nearest edge. */
function findNearestRow(positions: ArrayLike<number>, rows: Vector, point: Vector): number {
  const apart = (a: ArrayLike<number>, i: number, b: ArrayLike<number>, j: number): Vector =>
    [a[i]! - b[j]!, a[i + 1]! - b[j + 1]!, a[i + 2]! - b[j + 2]!];
  let found: number = rows[0];
  let least: number = Infinity;
  for (let i: number = 0; i < 3; ++i) {
    const [a, b] = [rows[i]!, rows[(i + 1) % 3]!];
    const edge: Vector = apart(positions, 3 * b, positions, 3 * a);
    const from: Vector = apart(point, 0, positions, 3 * a);
    const share: number = segmentShare(dot(edge, from), dot(edge, edge));
    const rest: Vector = [
      from[0] - share * edge[0], from[1] - share * edge[1], from[2] - share * edge[2],
    ];
    const distance: number = dot(rest, rest);
    if (distance >= least) continue;
    least = distance;
    const to: Vector = apart(point, 0, positions, 3 * b);
    found = dot(from, from) < dot(to, to) ? a : b;
  }
  return found;
}

/** Carry each point with the corners and the normal of its faces. */
function followGarment(
  binds: readonly (readonly IGarmentBind[])[],
  skin: ArrayLike<number>,
  out: Float32Array | Float64Array,
): void {
  for (const [i, faces] of binds.entries()) {
    let [x, y, z] = [0, 0, 0];
    for (const { rows, influence, weights, rise } of faces) {
      const [a, b, c] = [3 * rows[0], 3 * rows[1], 3 * rows[2]];
      const ux: number = skin[b]! - skin[a]!;
      const uy: number = skin[b + 1]! - skin[a + 1]!;
      const uz: number = skin[b + 2]! - skin[a + 2]!;
      const vx: number = skin[c]! - skin[a]!;
      const vy: number = skin[c + 1]! - skin[a + 1]!;
      const vz: number = skin[c + 2]! - skin[a + 2]!;
      const nx: number = uy * vz - uz * vy;
      const ny: number = uz * vx - ux * vz;
      const nz: number = ux * vy - uy * vx;
      // A face without area has no side, as in the source.
      const height: number = rise / (Math.hypot(nx, ny, nz) || Infinity);
      const [, v, w] = weights;
      x += influence * (skin[a]! + v * ux + w * vx + height * nx);
      y += influence * (skin[a + 1]! + v * uy + w * vy + height * ny);
      z += influence * (skin[a + 2]! + v * uz + w * vz + height * nz);
    }
    out[3 * i] = x;
    out[3 * i + 1] = y;
    out[3 * i + 2] = z;
  }
}

function dot(a: Vector, b: Vector): number {
  return a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
}
