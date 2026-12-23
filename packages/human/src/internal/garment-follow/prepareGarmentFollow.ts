import {
  AutoMovieGeometryMeshQueryHierarchyOperations,
  AutoMovieGeometryResultOperations,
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
import { frameGarmentFace } from "./frameGarmentFace";
import type { GarmentFollow } from "./GarmentFollow";

const { refuseGeometry } = AutoMovieGeometryResultOperations;
const { buildMeshQueryHierarchy, boundMeshQueryPoint } = AutoMovieGeometryMeshQueryHierarchyOperations;
const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

type Vector = IGarmentBind.Vector;

/** Edge of a cell of the lattice in metres, as in the cited program. */
const CELL: number = 0.022;

interface ITriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly rows: Vector;
}

/**
 * Bind points to a neutral skin, so that they keep their place on it and their
 * distance from it in every pose.
 *
 * The points lie in the cells of a sparse lattice. Each corner of a cell follows
 * the face of the skin nearest to it with its offset from there, and a point
 * takes the mean of the corners of its cell by its place in it. A trim, its
 * stitching and the cloth below so move by one field without a step and do not
 * part. A cell that reaches two limbs mixes them.
 *
 * Ported from Humanoit, `bind` in `src/clothing/tailored-bind.js` (revision
 * ab8ca9cf, MIT). There the offset of a corner turns with the joint of the
 * nearest skin. Here it turns with the face, as the pins do there, because a
 * posed skin comes without its joints.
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
  const sides: Map<number, number> = new Map();
  const triangles: ITriangle[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [row(indices[i]!), row(indices[i + 1]!), row(indices[i + 2]!)];
    if (a === b || b === c || c === a) continue;
    if (accepts && !(accepts(a) && accepts(b) && accepts(c))) continue;
    for (const rows of [[a, b], [b, c], [c, a]] as const) {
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
    const corners: IGarmentBind[] = [];
    const known: Map<string, number> = new Map();
    const places: Uint32Array = new Uint32Array(8 * points.length / 3);
    const weights: Float64Array = new Float64Array(places.length);
    for (let i: number = 0; i < points.length; i += 3) {
      const cell: number[] = [0, 1, 2].map((axis) => Math.floor(points[i + axis]! / CELL));
      const within: number[] = cell.map((low, axis) => points[i + axis]! / CELL - low);
      for (let k: number = 0; k < 8; ++k) {
        const step: number[] = [k & 1, k >> 1 & 1, k >> 2];
        const weight: number = within.reduce((product, share, axis) => product * (step[axis] ? share : 1 - share), 1);
        // A point on a wall of its cell counts fewer corners.
        if (weight === 0) continue;
        const spot: number[] = cell.map((low, axis) => low + step[axis]!);
        const key: string = spot.join();
        let id: number | undefined = known.get(key);
        if (id === undefined) {
          const place: Vector = [spot[0]! * CELL, spot[1]! * CELL, spot[2]! * CELL];
          const { rows, shares } = findNearestPoint(root, positions, place);
          const bound: IGarmentBind | null = bindGarmentPoint(positions, place, rows, shares);
          if (!bound)
            return refuseGeometry("mesh", "The skin below the cloth has no area.",
              { path: "wearer.positions", value: rows[0] });
          id = corners.length;
          known.set(key, id);
          corners.push(bound);
        }
        places[8 * i / 3 + k] = id;
        weights[8 * i / 3 + k] = weight;
      }
    }
    return { success: true, value: (skin, out) => followGarment(corners, places, weights, skin, out) };
  }
}

/** Find the point of the skin nearest to a point, as shares of its face. */
function findNearestPoint(
  root: IAutoMovieMeshQueryHierarchy<ITriangle>,
  positions: ArrayLike<number>,
  point: Vector,
): { readonly rows: Vector; readonly shares: Float64Array } {
  const weights: Float64Array = new Float64Array(3);
  const shares: Float64Array = new Float64Array(3);
  let found: Vector | null = null;
  let least: number = Infinity;
  visit(root, boundMeshQueryPoint(root, point));
  return { rows: found!, shares };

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
      if (distance >= least) continue;
      [least, found] = [distance, rows];
      shares.set(weights);
    }
  }
}

/** Carry the corners of the lattice with their faces, and every point with the corners of its cell. */
function followGarment(
  corners: readonly IGarmentBind[],
  places: Uint32Array,
  weights: Float64Array,
  skin: ArrayLike<number>,
  out: Float32Array | Float64Array,
): void {
  const posed: Float64Array = new Float64Array(3 * corners.length);
  for (const [i, { rows, shares, offset }] of corners.entries()) {
    const axes: readonly [Vector, Vector, Vector] | null = frameGarmentFace(skin, rows);
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 0; k < 3; ++k)
        place += shares[k]! * skin[3 * rows[k]! + axis]! + (axes ? offset[k]! * axes[k]![axis]! : 0);
      posed[3 * i + axis] = place;
    }
  }
  for (let i: number = 0; 8 * i < places.length; ++i)
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 8 * i; k < 8 * i + 8; ++k) place += weights[k]! * posed[3 * places[k]! + axis]!;
      out[3 * i + axis] = place;
    }
}
