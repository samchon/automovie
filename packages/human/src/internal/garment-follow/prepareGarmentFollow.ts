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
import type { GarmentFollow } from "./GarmentFollow";
import { prepareGarmentTurns } from "./prepareGarmentTurns";

const { refuseGeometry } = AutoMovieGeometryResultOperations;
const { buildMeshQueryHierarchy, boundMeshQueryPoint } = AutoMovieGeometryMeshQueryHierarchyOperations;
const { closestPointOnTriangle } = AutoMovieGeometryTriangleGeometryOperations;

type Vector = readonly [number, number, number];
interface ITriangle extends IAutoMovieMeshQueryHierarchy.IEntry {
  readonly rows: Vector;
}

/**
 * Bind points to a neutral skin, so that they keep their place on it and their
 * distance from it in every pose.
 *
 * A point holds on to the nearest point of the skin by its barycentric shares.
 * Each corner of that face carries the way from itself to the cloth as the skin
 * round it turns and stretches, and the point lies at the mean of the three by
 * the shares. Both the shares and the turns run on across an edge, so the cloth
 * passes from face to face without a step.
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
  const turnAt: ReturnType<typeof prepareGarmentTurns> = prepareGarmentTurns(positions, around);
  return { success: true, value: bind };

  function bind(
    points: ArrayLike<number>,
  ): IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null> {
    const binds: IGarmentBind[] = [];
    const turns: Map<number, NonNullable<ReturnType<typeof turnAt>>> = new Map();
    for (let i: number = 0; i < points.length; i += 3) {
      const point: Vector = [points[i]!, points[i + 1]!, points[i + 2]!];
      const { rows, shares } = findNearestPoint(root, positions, point);
      for (const row of rows) {
        if (turns.has(row)) continue;
        const turn: ReturnType<typeof turnAt> = turnAt(row);
        if (!turn)
          return refuseGeometry("mesh", "The skin below the cloth has no area.",
            { path: "wearer.positions", value: row });
        turns.set(row, turn);
      }
      binds.push(bindGarmentPoint(positions, point, rows, shares));
    }
    const order: Map<number, number> = new Map([...turns.keys()].map((row, i) => [row, 9 * i]));
    return { success: true, value: (skin, out) => {
      const posed: Float64Array = new Float64Array(9 * turns.size);
      for (const [row, turn] of turns) turn(skin, posed, order.get(row)!);
      followGarment(binds, order, posed, skin, out);
    } };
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

/** Carry each point with the corners of its face and the turn of the skin at each. */
function followGarment(
  binds: readonly IGarmentBind[],
  order: ReadonlyMap<number, number>,
  turns: Float64Array,
  skin: ArrayLike<number>,
  out: Float32Array | Float64Array,
): void {
  for (const [i, { rows, shares, ways }] of binds.entries())
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let corner: number = 0; corner < 3; ++corner) {
        const row: number = rows[corner]!;
        const at: number = order.get(row)! + 3 * axis;
        const [x, y, z] = ways[corner]!;
        place += shares[corner]! * (skin[3 * row + axis]! + turns[at]! * x + turns[at + 1]! * y + turns[at + 2]! * z);
      }
      out[3 * i + axis] = place;
    }
}
