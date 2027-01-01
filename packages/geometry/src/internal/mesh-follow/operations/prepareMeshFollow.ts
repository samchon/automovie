import type {
  IAutoMovieGeometryError,
  IAutoMovieMeshQueryHierarchy,
  IAutoMovieResult,
} from "@automovie/interface";

import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";
import { upperSum } from "../../binary64/directedOperations/upperSum";
import { refuseGeometry } from "../../geometry-result/refuseGeometry";
import { dot } from "../../vectors/tuple3/dot";
import type { IMeshBind } from "../IMeshBind";
import type { IMeshPlace } from "../IMeshPlace";
import type { IMeshSheet } from "../IMeshSheet";
import type { IMeshSurface } from "../IMeshSurface";
import type { MeshFollow } from "../MeshFollow";
import { bindMeshPoint } from "../bindMeshPoint";
import { prepareMeshDistance } from "../prepareMeshDistance";
import { prepareMeshReach } from "../prepareMeshReach";
import { boxMeshSheet } from "./boxMeshSheet";
import { findMeshPlace } from "./findMeshPlace";
import { frameMeshFace } from "./frameMeshFace";
import { measureMeshFace } from "./measureMeshFace";
import { prepareMeshSheet } from "./prepareMeshSheet";

/**
 * Bind points to a neutral skin to supply starting positions for each pose.
 * Across a bend the interpolated point can depart from its supporting face.
 * The caller must measure clearance on the final positions after settlement.
 *
 * Held particle indices use the given anchor directly, preserving its frame offset.
 * The remaining points lie in the cells of a sparse lattice. Each corner of a cell follows
 * the face of the skin nearest to it with its offset from there, and a point
 * takes the mean of the corners of its cell by its place in it. Nearby layers follow one field without a step.
 * With a seed error budget in metres, retain that mean only when its distance
 * from the posed anchor in the output precision is bounded by the budget.
 * Zero requests direct binding. Omission requests the lattice field itself.
 *
 * A cell in a narrow gap reaches skin on both sides of it, which
 * part in a pose. A point therefore takes a corner's nearest skin only where
 * that hangs together with the point's own place, and otherwise the nearest skin
 * round that place. Such a corner exists once for each skin it follows.
 *
 * @reference [Humanoit](https://github.com/azakhary/humanoit): the binding of tailored
 *   clothes, ported. There the offset of a corner turns with the joint of the nearest skin.
 *   Here it turns with the face, as the pins do there, because a posed skin comes without its
 *   joints. The skin on one side of a gap is told from the other here by the way over the surface
 *
 * @param skin The neutral skin, whose copies of a row along a seam its indices name as one.
 * @returns The binding of `XYZ` triples in metres, or why the skin cannot
 *   carry them.
 */
export function prepareMeshFollow(
  skin: IMeshSurface,
  preparedSheet: IMeshSheet | undefined,
  preparedRoot: IAutoMovieMeshQueryHierarchy<boxMeshSheet.IEntry> | undefined,
  { cell: spacing, detour, home: radius, subject = "bound points" }: {
    /** Name of what follows the surface in findings for the caller. */
    readonly subject?: string;
    /** Positive lattice spacing in metres. */
    readonly cell: number;
    /** Additional surface reach in metres before treating layers as separate. */
    readonly detour: number;
    /** Radius in metres of the connected fallback search. */
    readonly home: number;
  },
): IAutoMovieResult<
  (
    points: ArrayLike<number>,
    anchors?: Uint32Array,
    held?: readonly number[],
    maxSeedError?: number,
  ) => IAutoMovieResult<MeshFollow, IAutoMovieGeometryError, null>,
  IAutoMovieGeometryError,
  null
> {
  const { positions } = skin;
  // Reject infinite or nonpositive lattice parameters before building the grid.
  if (spacing > 0 && spacing < Infinity) {
    // Valid positive spacing.
  } else
    return refuseGeometry("mesh", "The lattice needs a finite positive spacing.", { path: "cell", value: spacing });
  if (detour >= 0 && detour < Infinity) {
    // Valid nonnegative detour.
  } else
    return refuseGeometry("mesh", "The allowed detour must be finite and nonnegative.", { path: "detour", value: detour });
  if (radius >= 0 && radius < Infinity) {
    // Valid nonnegative search radius.
  } else
    return refuseGeometry("mesh", "The search radius must be finite and nonnegative.", { path: "home", value: radius });
  const sheet = preparedSheet ?? prepareMeshSheet(skin.indices, positions.length / 3);
  if (sheet.nonmanifold !== undefined)
    return refuseGeometry("mesh", "More than two faces of the skin share an edge.",
      { path: "skin.indices", value: sheet.nonmanifold });
  if (!sheet.indices.length)
    return refuseGeometry("mesh", `The skin has no face that may carry ${subject}.`, { path: "skin.indices" });
  const root = preparedRoot ?? boxMeshSheet(sheet, positions);
  const nearest = (point: Vector): IMeshPlace => findMeshPlace(
    root,
    sheet.indices,
    positions,
    point,
  )!;
  return { success: true, value: bind };

  function bind(
    points: ArrayLike<number>,
    anchors?: Uint32Array,
    held?: readonly number[],
    maxSeedError?: number,
  ): IAutoMovieResult<MeshFollow, IAutoMovieGeometryError, null> {
    if (anchors)
      for (const [i, face] of anchors.entries())
        if (face >= sheet.ordinals.length)
          return refuseGeometry("mesh", "The anchor must name a retained face.", { path: `anchors[${i}]`, value: face });
    if (maxSeedError !== undefined && !(maxSeedError >= 0 && maxSeedError < Infinity))
      return refuseGeometry("mesh", "The seed error must be finite and nonnegative.",
        { path: "maxSeedError", value: maxSeedError });
    const fixed = held?.length ? new Set(held) : undefined;
    const check = maxSeedError !== undefined && maxSeedError > 0
      ? { limit: maxSeedError, direct: new Uint32Array(points.length / 3) }
      : undefined;
    const corners: IMeshBind[] = [];
    /** Of each corner, the place of its face among those that carry any. */
    const carriers: number[] = [];
    const order: Map<number, number> = new Map();
    const free: Map<string, IMeshPlace> = new Map();
    const known: Map<string, number> = new Map();
    const places: Uint32Array = new Uint32Array(8 * points.length / 3);
    const weights: Float64Array = new Float64Array(places.length);
    const shares: Float64Array = new Float64Array(3);
    for (let i: number = 0; i < points.length; i += 3) {
      const point: Vector = [points[i]!, points[i + 1]!, points[i + 2]!];
      const face = anchors?.[i / 3];
      // The contact pass already found the supporting face. Recover its
      // barycentric location without another search across the whole skin.
      const own: IMeshPlace = face === undefined
        ? nearest(point)
        : {
            face,
            distance: measureMeshFace(
              sheet.indices,
              positions,
              face,
              ...point,
              shares,
            ),
            shares: [shares[0]!, shares[1]!, shares[2]!],
          };
      // Held points must follow their stated carrier, even across a hinge.
      // If binary64 cannot distinguish consecutive lattice indices or store
      // both corner coordinates, use the same direct attachment instead.
      const scaled = maxSeedError === 0 || fixed?.has(i / 3)
        ? undefined
        : point.map((value) => value / spacing);
      const cell = scaled?.map(Math.floor);
      const directOnly = !scaled || !cell || cell.some((index) =>
        Math.abs(index) > Number.MAX_SAFE_INTEGER ||
        Math.abs(index * spacing) === Infinity ||
        Math.abs((index + 1) * spacing) === Infinity
      );
      if (directOnly || check) {
        const rows = rowsOf(own.face);
        const bound = bindMeshPoint(positions, point, rows, own.shares);
        if (!bound)
          return refuseGeometry("mesh", `The skin below the ${subject} has no area.`,
            { path: "skin.positions", value: rows[0] });
        if (directOnly) {
          places[8 * i / 3] = corners.length;
          weights[8 * i / 3] = 1;
        } else if (check) {
          // One-based so zero skips points already carried directly.
          check.direct[i / 3] = corners.length + 1;
        }
        corners.push(bound);
        if (!order.has(own.face)) order.set(own.face, order.size);
        carriers.push(order.get(own.face)!);
      }
      if (directOnly) continue;
      const home: Vector = placeOf(own);
      let search: ReturnType<typeof prepareMeshReach> | undefined;
      let around: readonly number[] | undefined;
      const reach = (): ReturnType<typeof prepareMeshReach> => {
        search ??= prepareMeshReach(sheet, positions, own.face, home);
        return search;
      };
      const joined = (place: IMeshPlace): boolean => {
        if (own.face === place.face) return true;
        const [x, y, z] = placeOf(place);
        return reach().includes(
          place.face,
          hypotBinary64(x - home[0], y - home[1], z - home[2]) + detour,
        );
      };
      const within = scaled.map((value, axis) => value - cell[axis]!);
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
        const at: Vector = [spot[0]! * spacing, spot[1]! * spacing, spot[2]! * spacing];
        let place: IMeshPlace | undefined = free.get(corner);
        if (!place) free.set(corner, place = nearest(at));
        if (!joined(place))
          place = nearestRound(around ??= reach().within(radius), at, joined);
        const key: string = `${corner} ${place.face}`;
        let id: number | undefined = known.get(key);
        if (id === undefined) {
          const rows: Vector = rowsOf(place.face);
          const bound: IMeshBind | null = bindMeshPoint(
            positions,
            at,
            rows,
            place.shares,
          );
          if (!bound)
            return refuseGeometry("mesh", `The skin below the ${subject} has no area.`,
              { path: "skin.positions", value: rows[0] });
          id = corners.length;
          known.set(key, id);
          corners.push(bound);
          if (!order.has(place.face)) order.set(place.face, order.size);
          carriers.push(order.get(place.face)!);
        }
        places[8 * i / 3 + k] = id;
        weights[8 * i / 3 + k] = weight;
      }
    }
    return {
      success: true,
      value: (skin, out, report) =>
        followMesh(
          corners,
          carriers,
          places,
          weights,
          skin,
          out,
          sheet,
          positions,
          check,
          report,
        ),
    };
  }

  function rowsOf(face: number): Vector {
    return [
      sheet.indices[3 * face]!,
      sheet.indices[3 * face + 1]!,
      sheet.indices[3 * face + 2]!,
    ];
  }

  function placeOf({ face, shares }: IMeshPlace): Vector {
    const rows: Vector = rowsOf(face);
    const along = (axis: number): number =>
      rows.reduce(
        (sum, row, corner) => sum + shares[corner]! * positions[3 * row + axis]!,
        0,
      );
    return [along(0), along(1), along(2)];
  }

  function nearestRound(
    faces: readonly number[],
    point: Vector,
    joined: (place: IMeshPlace) => boolean,
  ): IMeshPlace {
    let connected: boolean | undefined;
    const query = prepareMeshDistance(sheet.indices, positions, ...point);
    const { weights } = query;
    let best: ReturnType<typeof query.measure> | undefined;
    let place: IMeshPlace = {
      face: faces[0]!,
      shares: [0, 0, 0],
      distance: Infinity,
    };
    for (const face of faces) {
      const trial = query.measure(face);
      const { distance } = trial;
      const order = best ? query.compare(trial, best) : -1;
      if (order < 0) {
        best = trial;
        connected = undefined;
        place = { face, shares: [weights[0]!, weights[1]!, weights[2]!], distance };
      } else if (order === 0) {
        const candidate: IMeshPlace = {
          face,
          shares: [weights[0]!, weights[1]!, weights[2]!],
          distance,
        };
        // Match the hierarchy on a shared edge, even when a closer
        // disconnected sheet made us approach it from the other face,
        // without jumping across a gap to an unjoined wall.
        const reach = joined(candidate);
        connected ??= joined(place);
        if ((reach && !connected) || (reach === connected && face < place.face)) {
          best = trial;
          place = candidate;
          connected = reach;
        }
      }
    }
    return place;
  }
}

type Vector = IMeshBind.Vector;

/** Carry the corners of the lattice with their faces, and every point with the corners of its cell. */
function followMesh(
  corners: readonly IMeshBind[],
  carriers: readonly number[],
  places: Uint32Array,
  weights: Float64Array,
  skin: ArrayLike<number>,
  out: Float32Array | Float64Array,
  sheet: IMeshSheet,
  rest: ArrayLike<number>,
  check: { readonly limit: number; readonly direct: Uint32Array } | undefined,
  report?: (face: number) => void,
): void {
  const posed: Float64Array = new Float64Array(3 * corners.length);
  /** The frame of each face that carries a corner, read once for all its corners. */
  const frames: Frame[] = [];
  for (let i: number = 0; i < corners.length; ++i) {
    const { rows, shares, offset }: IMeshBind = corners[i]!;
    const carrier = carriers[i]!;
    frames[carrier] ??=
      frameMeshFace(skin, rows) ?? carryFrame(rows, sheet, rest, skin, (
        face: number,
      ): void => report?.(face));
    const axes: Frame = frames[carrier]!;



    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 0; k < 3; ++k)
        place +=
          shares[k]! * skin[3 * rows[k]! + axis]! + offset[k]! * axes[k]![axis]!;
      posed[3 * i + axis] = place;
    }
  }
  for (let i: number = 0; 8 * i < places.length; ++i) {
    for (let axis: number = 0; axis < 3; ++axis) {
      let place: number = 0;
      for (let k: number = 8 * i; k < 8 * i + 8; ++k)
        if (weights[k] !== 0) place += weights[k]! * posed[3 * places[k]! + axis]!;
      out[3 * i + axis] = place;
    }
    if (!check || !check.direct[i]) continue;
    const start = 3 * (check.direct[i]! - 1);
    // The outward-rounded sum of absolute differences bounds Euclidean
    // displacement even at a fold. Compare what each path would store.
    let bound = 0;
    for (let axis = 0; axis < 3; ++axis) {
      const value = posed[start + axis]!;
      const anchor = out.BYTES_PER_ELEMENT === 4 ? Math.fround(value) : value;
      const seed = out[3 * i + axis]!;
      const gap = seed >= anchor ? upperSum(seed, -anchor) : upperSum(anchor, -seed);
      bound = upperSum(bound, gap);
    }
    if (!(bound <= check.limit))
      for (let axis = 0; axis < 3; ++axis) out[3 * i + axis] = posed[start + axis]!;
  }
}

type Frame = readonly [Vector, Vector, Vector];

/** A collapsed face keeps its barycentric anchors. Transport its offset
 * by the change of frame across a surviving shared edge.
 * @reference R. Sumner and J. Popović, Deformation Transfer for Triangle Meshes, 2004.
 */
function carryFrame(
  rows: Vector, sheet: IMeshSheet, rest: ArrayLike<number>,
  skin: ArrayLike<number>, report: (face: number) => void,
): Frame {
  const own: Frame = frameMeshFace(rest, rows)!;
  let source: number | undefined;
  for (let edge: number = 0; edge < 3; ++edge) {
    const a: number = rows[edge]!;
    const b: number = rows[(edge + 1) % 3]!;
    for (let i: number = sheet.starts[a]!; i < sheet.starts[a + 1]!; ++i) {
      const other: number = sheet.faces[i]!;
      const k: number = 3 * other;
      const adjacent: Vector = [
        sheet.indices[k]!,
        sheet.indices[k + 1]!,
        sheet.indices[k + 2]!,
      ];
      if (
        adjacent[0] === rows[0] &&
        adjacent[1] === rows[1] &&
        adjacent[2] === rows[2]
      ) {
        source = sheet.ordinals[other]!;
        continue;
      }
      if (!adjacent.includes(b)) continue;
      const before: Frame | null = frameMeshFace(rest, adjacent);
      const after: Frame | null = frameMeshFace(skin, adjacent);
      if (!before || !after) continue;
      const turn = (axis: Vector): Vector => {
        const x: number = dot(axis, before[0]);
        const y: number = dot(axis, before[1]);
        const z: number = dot(axis, before[2]);
        const at = (i: number): number => x * after[0][i]! +
          y * after[1][i]! +
          z * after[2][i]!;
        return [at(0), at(1), at(2)];
      };
      return [turn(own[0]), turn(own[1]), turn(own[2])];
    }
  }
  report(source!);
  return own;
}
