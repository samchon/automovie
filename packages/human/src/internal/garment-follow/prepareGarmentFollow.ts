import { AutoMovieGeometryResultOperations } from "@automovie/geometry";
import type {
  IAutoMovieGarmentWearer,
  IAutoMovieGeometryError,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieResult,
} from "@automovie/interface";

import { garmentWearerRows } from "../garment-wearer/garmentWearerRows";
import type { GarmentFollow } from "./GarmentFollow";
import type { IGarmentBind } from "./IGarmentBind";
import type { IGarmentPlace } from "./IGarmentPlace";
import type { IGarmentSheet } from "./IGarmentSheet";
import { bindGarmentPoint } from "./bindGarmentPoint";
import { boxGarmentSheet } from "./boxGarmentSheet";
import { findGarmentPlace } from "./findGarmentPlace";
import { frameGarmentFace } from "./frameGarmentFace";
import { measureGarmentFace } from "./measureGarmentFace";
import { prepareGarmentSheet } from "./prepareGarmentSheet";
import { spreadGarmentSheet } from "./spreadGarmentSheet";

const { refuseGeometry } = AutoMovieGeometryResultOperations;

/**
 * Bind points to a neutral skin, so that they keep their place on it and their
 * distance from it in every pose.
 *
 * The points lie in the cells of a sparse lattice. Each corner of a cell follows
 * the face of the skin nearest to it with its offset from there, and a point
 * takes the mean of the corners of its cell by its place in it. A trim, its
 * stitching and the cloth below so move by one field without a step and do not
 * part.
 *
 * A cell in an armpit or between the thighs reaches the skin of two limbs, which
 * part in a pose. A point therefore takes a corner's nearest skin only where
 * that hangs together with the point's own place, and otherwise the nearest skin
 * round that place. Such a corner exists once for each skin it follows.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the binding of tailored
 *   clothes, ported. There the offset of a corner turns with the joint of the nearest skin.
 *   Here it turns with the face, as the pins do there, because a posed skin comes without its
 *   joints. The skin of one limb is told from another here by the way over the surface
 *
 * @returns The binding of `XYZ` triples in metres, or why the skin cannot
 *   carry them.
 */
export function prepareGarmentFollow(
  wearer: IAutoMovieGarmentWearer,
): IAutoMovieResult<
  (
    points: ArrayLike<number>,
  ) => IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
  const { positions, indices, accepts } = wearer;
  const count: number = positions.length / 3;
  const shared: Uint32Array | undefined = garmentWearerRows(wearer, accepts);
  const row = (vertex: number): number => shared?.[vertex] ?? vertex;
  const sides: Map<number, number> = new Map();
  const kept: number[] = [];
  for (let i: number = 0; i < indices.length; i += 3) {
    const [a, b, c] = [
      row(indices[i]!),
      row(indices[i + 1]!),
      row(indices[i + 2]!),
    ];
    if (a === b || b === c || c === a) continue;
    if (accepts && !(accepts(a) && accepts(b) && accepts(c))) continue;
    for (const rows of [
      [a, b],
      [b, c],
      [c, a],
    ] as const) {
      const side: number = Math.min(rows[0], rows[1]) * count +
        Math.max(rows[0], rows[1]);
      const faces: number = (sides.get(side) ?? 0) + 1;
      if (faces > 2)
        return refuseGeometry("mesh", "More than two faces of the skin share an edge.",
          { path: "wearer.indices", value: i / 3 });
      sides.set(side, faces);
    }
    kept.push(a, b, c);
  }
  if (!kept.length)
    return refuseGeometry("mesh", "The skin has no face that may carry cloth.", { path: "wearer.indices" });
  const sheet: IGarmentSheet = prepareGarmentSheet(kept, count);
  const root: IAutoMovieMeshQueryHierarchy<boxGarmentSheet.IEntry> = boxGarmentSheet(
    sheet,
    positions,
  );
  const nearest = (point: Vector): IGarmentPlace => findGarmentPlace(
    root,
    sheet.indices,
    positions,
    point,
  )!;
  return { success: true, value: bind };

  function bind(
    points: ArrayLike<number>,
  ): IAutoMovieResult<GarmentFollow, IAutoMovieGeometryError, null> {
    const corners: IGarmentBind[] = [];
    const free: Map<string, IGarmentPlace> = new Map();
    const known: Map<string, number> = new Map();
    const places: Uint32Array = new Uint32Array(8 * points.length / 3);
    const weights: Float64Array = new Float64Array(places.length);
    for (let i: number = 0; i < points.length; i += 3) {
      const own: IGarmentPlace = nearest([
        points[i]!,
        points[i + 1]!,
        points[i + 2]!,
      ]);
      const home: Vector = placeOf(own);
      const cell: number[] = [0, 1, 2].map((axis) =>
        Math.floor(points[i + axis]! / CELL),
      );
      const within: number[] = cell.map(
        (low, axis) => points[i + axis]! / CELL - low,
      );
      for (let k: number = 0; k < 8; ++k) {
        const step: number[] = [k & 1, k >> 1 & 1, k >> 2];
        const weight: number = within.reduce(
          (product, share, axis) => product * (step[axis] ? share : 1 - share),
          1,
        );
        // A point on a wall of its cell counts fewer corners.
        if (weight === 0) continue;
        const spot: number[] = cell.map((low, axis) => low + step[axis]!);
        const corner: string = spot.join();
        const at: Vector = [spot[0]! * CELL, spot[1]! * CELL, spot[2]! * CELL];
        let place: IGarmentPlace | undefined = free.get(corner);
        if (!place) free.set(corner, place = nearest(at));
        if (!joined(own.face, home, place))
          place = nearestRound(own.face, home, at);
        const key: string = `${corner} ${place.face}`;
        let id: number | undefined = known.get(key);
        if (id === undefined) {
          const rows: Vector = rowsOf(place.face);
          const bound: IGarmentBind | null = bindGarmentPoint(
            positions,
            at,
            rows,
            place.shares,
          );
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
    return {
      success: true,
      value: (skin, out) => followGarment(corners, places, weights, skin, out),
    };
  }

  function rowsOf(face: number): Vector {
    return [
      sheet.indices[3 * face]!,
      sheet.indices[3 * face + 1]!,
      sheet.indices[3 * face + 2]!,
    ];
  }

  function placeOf({ face, shares }: IGarmentPlace): Vector {
    const rows: Vector = rowsOf(face);
    const along = (axis: number): number =>
      rows.reduce(
        (sum, row, corner) => sum + shares[corner]! * positions[3 * row + axis]!,
        0,
      );
    return [along(0), along(1), along(2)];
  }

  /** Whether the skin hangs together from a point's own face to a place, no further away than that place. */
  function joined(face: number, home: Vector, place: IGarmentPlace): boolean {
    if (face === place.face) return true;
    const [x, y, z] = placeOf(place);
    const radius: number = Math.hypot(x - home[0], y - home[1], z - home[2]) +
      DETOUR;
    return spreadGarmentSheet(
      sheet,
      positions,
      face,
      home,
      radius,
      (next) => next === place.face,
    );
  }

  function nearestRound(
    from: number,
    home: Vector,
    point: Vector,
  ): IGarmentPlace {
    const weights: Float64Array = new Float64Array(3);
    let place: IGarmentPlace = {
      face: from,
      shares: [0, 0, 0],
      distance: Infinity,
    };
    spreadGarmentSheet(sheet, positions, from, home, HOME, (face) => {
      const distance: number = measureGarmentFace(
        sheet.indices,
        positions,
        face,
        ...point,
        weights,
      );
      if (distance < place.distance)
        place = { face, shares: [weights[0]!, weights[1]!, weights[2]!], distance };
      return false;
    });
    return place;
  }
}

type Vector = IGarmentBind.Vector;

/** Edge of a cell of the lattice in metres, as in the cited program. */
const CELL: number = 0.022;

/** How much further in metres than its nearest skin a corner may be reached over the skin. */
const DETOUR: number = 0.004;

/** Skin in metres round the place of a point that its corners may follow instead. */
const HOME: number = 0.05;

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
    const axes: readonly [Vector, Vector, Vector] | null = frameGarmentFace(
      skin,
      rows,
    );
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 0; k < 3; ++k)
        place +=
          shares[k]! * skin[3 * rows[k]! +
          axis]! + (axes ? offset[k]! * axes[k]![axis]! : 0);
      posed[3 * i + axis] = place;
    }
  }
  for (let i: number = 0; 8 * i < places.length; ++i)
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 8 *
        i; k < 8 * i + 8; ++k)
        place += weights[k]! * posed[3 * places[k]! +
        axis]!;
      out[3 * i + axis] = place;
    }
}
