import type {
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceLayer } from "../../space/AutoMovieGeometrySurfaceLayer";
import {
  cosBinary64,
  powBinary64,
  tanBinary64,
} from "../binary64/binary64Operations";
import { missGeometry } from "../geometry-result/missGeometry";
import { prepareNearestSurfacePoint } from "../mesh-nearest/prepareNearestSurfacePoint";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { addScaled } from "../vectors/vector3/addScaled";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import { EDGES_ACROSS } from "./EDGES_ACROSS";
import type { ICorners } from "./ICorners";
import type { INearSolid } from "./INearSolid";
import type { ISpan } from "./ISpan";
import { depthAlong } from "./depthAlong";
import { divideNear } from "./divideNear";
import { holdsPoint } from "./holdsPoint";
import { joinSpans } from "./joinSpans";
import { listNearSolids } from "./listNearSolids";
import { measureCorners } from "./measureCorners";
import { prepareCorners } from "./prepareCorners";
import { readCorner } from "./readCorner";
import { spanPoints } from "./spanPoints";
import { weldSurface } from "./weldSurface";

/** Work out the depth of the matter over each corner row by row. */
export function prepareSurfaceLayer({
  positions,
  indices,
  up,
  repose,
  seconds,
  patches,
  lays,
  presses,
  leaves = [],
}: AutoMovieGeometrySurfaceLayer.IProps): IAutoMovieResult<
  AutoMovieGeometrySurfaceLayer.IPrepared,
  IAutoMovieGeometryError,
  AutoMovieGeometrySurfaceLayer.IPrepared
> {
  const errors: IAutoMovieGeometryError[] = [];
  const welded: ReturnType<typeof weldSurface> = weldSurface(
    positions,
    indices,
  );
  const slope: number = repose < STICKS
    ? tanBinary64(repose * DEG2RAD)
    : Infinity;
  const least: number = cosBinary64(repose * DEG2RAD);
  const spreads: readonly number[] = lays.map((lay) => spreadOf(lay, slope));

  // Matter stands above the surface, so what passes over it is looked for that much farther out.
  const whole: ISpan = spanPoints(welded.positions);
  const reach: number = patches.reduce((sum, { depth }) => sum + depth, 0) +
    lays.reduce((sum, { volumes }, i) => sum + peakOf(sumOf(volumes), spreads[i]!), 0);
  const near: readonly INearSolid[] = listNearSolids(
    presses,
    {
      least: whole.least.map((value) => value - reach),
      most: whole.most.map((value) => value + reach),
    },
    (error) => void errors.push(error),
  );
  // Refine the receiving surface even when the source is above it.
  const nearest = lays.length || patches.some(({ within }) => within)
    ? prepareNearestSurfacePoint(welded.positions, welded.indices)
    : undefined;
  function receiving(place: IAutoMovieVector3): IAutoMovieVector3 {
    const hit = nearest?.([place.x, place.y, place.z]);
    return hit
      ? { x: hit.point[0]!, y: hit.point[1]!, z: hit.point[2]! }
      : place;
  }
  const divided: ReturnType<typeof divideNear> = divideNear(
    welded.positions,
    welded.indices,
    joinSpans([
      ...near.map(({ span, size }) => ({
        span: { least: span.least.map((value) => value - reach), most: span.most.map((
          value,
        ) => value + reach) },
        size,
      })),
      ...patches.flatMap(({ within }) => (within ? [around(receiving(within.place), within.radius)] : [])),
      ...lays.flatMap(({ places, volumes }, i) =>
        places.flatMap((place, row) => (place && volumes[row]! > 0 ? [around(receiving(place), spreads[i]!)] : []))),
    ]),
  );
  if (!divided.whole)
    errors.push(missGeometry("surface", "The surface has too many triangles, so the matter over it is drawn coarser than what passes.", {
      path: "$input.presses", value: divided.indices.length / 3, expected: "Fewer places at which matter is laid or taken off",
      fix: "Divide the surface into several, or shorten the time in which it is seen.",
    }));
  const count: number = divided.positions.length / 3;
  const { normals, areas }: ReturnType<typeof measureCorners> = measureCorners(
    divided.positions,
    divided.indices,
  );
  const at: readonly IAutoMovieVector3[] = Array.from(
    { length: count },
    (_, corner) => readCorner(divided.positions, corner),
  );
  const outward: readonly IAutoMovieVector3[] = at.map((_, corner) =>
    readCorner(normals, corner),
  );
  const found: ICorners = prepareCorners(divided.positions);

  const depths: Float64Array = new Float64Array(count);
  let laid: number = 0;
  let taken: number = 0;
  for (const { depth, within } of patches) {
    if (!within) {
      for (let corner: number = 0; corner < count; ++corner) {
        if (slope < Infinity && dot(outward[corner]!, up) < least) continue;
        depths[corner] = depths[corner]! + depth;
      }
      continue;
    }
    if (count === 0) continue;
    const middle: number = nearestTo(within.place);
    // Bounded circular patches only affect corners within `within.radius` of `at[middle]`.
    found.within(pointSpan(at[middle]!), within.radius, (corner) => {
      if (slope < Infinity && dot(outward[corner]!, up) < least) return;
      const inside: number = within.radius - awayFrom(middle, corner);
      if (inside > 0)
        depths[corner] = depths[corner]! + Math.min(depth, inside * slope);
    });
  }

  const rows: INearSolid[][] = seconds.map(() => []);
  for (const one of near) rows[one.row]?.push(one);
  // Visit each local row once. Overlapping deposits stay in declaration order.
  const deposits: [IAutoMovieVector3, number, number][][] = seconds.map(() => []);
  for (const [i, { places, volumes, offset = 0 }] of lays.entries())
    for (const [local, place] of places.entries()) {
      const volume = volumes[local]!;
      if (place && volume > 0)
        deposits[offset + local]?.push([place, volume, spreads[i]!]);
    }
  /** The rows at which the depth over a corner is another one than before. */
  const tracks: (readonly [row: number, depth: number])[][] = at.map(() => []);
  /** Corners whose depth may have changed since the last row. Those of the patches come first. */
  const changed: Set<number> = new Set();
  /** No matter stood higher until now. */
  let highest: number = 0;
  for (let corner: number = 0; corner < count; ++corner) {
    if (depths[corner] === 0) continue;
    changed.add(corner);
    highest = Math.max(highest, depths[corner]!);
  }
  for (const [row, solids] of rows.entries()) {
    if (count > 0)
      for (const [place, volume, spread] of deposits[row]!)
        lay(place, volume, spread);
    for (const { body, place, span } of solids) {
      const back: IAutoMovieQuaternion = inverse(place.rotation);
      found.within(span, highest, (corner, point) => {
        const depth: number = depths[corner]!;
        if (depth === 0 || !holdsPoint(span, point, depth)) return;
        const off: number = depthAlong(
          body,
          rotateVector(
            back,
            subtract(addScaled(point, outward[corner]!, depth), place.position),
          ),
          rotateVector(back, outward[corner]!),
          depth,
        );
        if (off === 0) return;
        depths[corner] = depth - off;
        taken += off * areas[corner]!;
        changed.add(corner);
      });
    }
    if (leaves[row]! > 0) leave(leaves[row]!);
    for (const corner of changed)
      if ((tracks[corner]!.at(-1)?.[1] ??
        0) !== depths[corner]!)
        tracks[corner]!.push([row, depths[corner]!]);
    changed.clear();
  }

  // Only the triangles that ever bear matter are kept.
  const numbers: Int32Array = new Int32Array(count).fill(-1);
  const corners: number[] = [];
  const kept: number[] = [];
  for (let first: number = 0; first < divided.indices.length; first += 3) {
    const a: number = divided.indices[first]!;
    const b: number = divided.indices[first + 1]!;
    const c: number = divided.indices[first + 2]!;
    if (
      tracks[a]!.length === 0 &&
      tracks[b]!.length === 0 &&
      tracks[c]!.length === 0
    )
      continue;
    for (const corner of [a, b, c]) {
      if (numbers[corner]! < 0) numbers[corner] = corners.push(corner) - 1;
      kept.push(numbers[corner]!);
    }
  }

  // Split corners into static (constant depth from row 0 onward) and dynamic
  // (changing across rows) so `read(second)` copies `base` and only updates dynamic corners.
  const cornerCount: number = corners.length;
  const baseDepths: Float32Array = new Float32Array(cornerCount);
  const dynamicSlots: number[] = [];
  const dynamicRows: Int32Array[] = [];
  const dynamicValues: Float64Array[] = [];
  for (let slot: number = 0; slot < cornerCount; ++slot) {
    const track: readonly (readonly [number, number])[] = tracks[corners[slot]!]!;
    if (track.length === 0) continue;
    if (track.length === 1 && track[0]![0] === 0) {
      baseDepths[slot] = track[0]![1];
      continue;
    }
    dynamicSlots.push(slot);
    const tRows: Int32Array = new Int32Array(track.length);
    const tVals: Float64Array = new Float64Array(track.length);
    for (let k: number = 0; k < track.length; ++k) {
      tRows[k] = track[k]![0];
      tVals[k] = track[k]![1];
    }
    dynamicRows.push(tRows);
    dynamicValues.push(tVals);
  }
  const dynamicSlotArray: Int32Array = Int32Array.from(dynamicSlots);
  const secondCount: number = seconds.length;

  const value: AutoMovieGeometrySurfaceLayer.IPrepared = {
    positions: Float64Array.from(corners.flatMap((corner) => [at[corner]!.x, at[corner]!.y, at[corner]!.z])),
    normals: Float64Array.from(corners.flatMap((corner) => [outward[corner]!.x, outward[corner]!.y, outward[corner]!.z])),
    indices: Uint32Array.from(kept),
    read: (second) => {
      const out: Float32Array = baseDepths.slice();
      if (dynamicSlotArray.length === 0 || secondCount === 0) return out;
      const next: number = upperBound(seconds, second);
      const row: number = next >= secondCount ? secondCount - 1 : Math.max(0, next - 1);
      const share: number =
        next <= 0 || next >= secondCount
          ? 0
          : (second - seconds[row]!) / (seconds[next]! - seconds[row]!);
      const oneMinusShare: number = 1 - share;
      for (let d: number = 0; d < dynamicSlotArray.length; ++d) {
        const tRows: Int32Array = dynamicRows[d]!;
        const tVals: Float64Array = dynamicValues[d]!;
        const last: number = lastAtTyped(tRows, row);
        const now: number = last < 0 ? 0 : tVals[last]!;
        out[dynamicSlotArray[d]!] =
          share > 0 && last + 1 < tRows.length && tRows[last + 1] === row + 1
            ? oneMinusShare * now + share * tVals[last + 1]!
            : now;
      }
      return out;
    },
    laid,
    taken,
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };

  /** Lay matter around the corner nearest to a place as a round cap that holds exactly the volume. */
  function lay(place: IAutoMovieVector3, volume: number, radius: number): void {
    const middle: number = nearestTo(place);
    const weights: Map<number, number> = new Map();
    let held: number = 0;
    found.within(pointSpan(at[middle]!), radius, (corner) => {
      const share: number = awayFrom(middle, corner) / radius;
      const weight: number = 1 - share * share;
      if (!(weight > 0)) return;
      weights.set(corner, weight);
      held += weight * areas[corner]!;
    });
    if (!(held > 0)) return;
    laid += volume;
    for (const [corner, weight] of weights) {
      depths[corner] = depths[corner]! + (volume * weight) / held;
      highest = Math.max(highest, depths[corner]!);
      changed.add(corner);
    }
  }

  /** Thin the matter everywhere by the share that leaves. */
  function leave(volume: number): void {
    const held: number = depths.reduce(
      (sum, depth, corner) => sum + depth * areas[corner]!,
      0,
    );
    if (!(held > 0)) return;
    const share: number = Math.min(1, volume / held);
    taken += share * held;
    for (let corner: number = 0; corner < count; ++corner) {
      if (depths[corner] === 0) continue;
      depths[corner] = depths[corner]! * (1 - share);
      changed.add(corner);
    }
  }

  /** The corner nearest to a place, the first one of several. */
  function nearestTo(place: IAutoMovieVector3): number {
    let best: number = 0;
    let least: number = Infinity;
    // The box doubles until it holds a corner that lies no farther than its sides.
    for (let reach: number = found.edge; !(least <= reach); reach *= 2)
      found.within(pointSpan(place), reach, (corner, point) => {
        const away: number = distance(point, place);
        if (away < least || (away === least && corner < best))
          [best, least] = [corner, away];
      });
    return best;
  }

  /** How far a corner is from the middle of a round place, never reached through the body to its far side. */
  function awayFrom(middle: number, corner: number): number {
    return dot(outward[middle]!, outward[corner]!) > 0
      ? distance(at[middle]!, at[corner]!)
      : Infinity;
  }
}

/** Slope from which on matter sticks to every face, degrees. */
const STICKS: number = 90;

/**
 * How wide matter lies in a track, so that no heap in it is steeper than its repose.
 *
 * A cap with the depth `peak * (1 - r^2 / R^2)` holds `peak * PI * R^2 / 2` and is steepest at its rim, with
 * the slope `2 * peak / R`. The fullest place of the track is what lands within one radius of it.
 */
function spreadOf(
  { places, volumes, radius }: AutoMovieGeometrySurfaceLayer.ILay,
  slope: number,
): number {
  if (slope === Infinity) return radius;
  const landed: readonly (readonly [IAutoMovieVector3, number])[] = places.flatMap((
    place,
    row,
  ) =>
    (place && volumes[row]! > 0 ? [[place, volumes[row]!] as const] : []));
  let fullest: number = 0;
  if (landed.length <= 16 || !(radius > 0)) {
    for (let i: number = 0; i < landed.length; ++i) {
      const middle: IAutoMovieVector3 = landed[i]![0];
      let sum: number = 0;
      for (let j: number = 0; j < landed.length; ++j) {
        if (distance(landed[j]![0], middle) <= radius) sum += landed[j]![1];
      }
      if (sum > fullest) fullest = sum;
    }
  } else {
    const cells: Map<string, (readonly [IAutoMovieVector3, number])[]> = new Map();
    for (let i: number = 0; i < landed.length; ++i) {
      const entry = landed[i]!;
      const p: IAutoMovieVector3 = entry[0];
      const key: string = `${Math.floor(p.x / radius)},${Math.floor(p.y / radius)},${Math.floor(p.z / radius)}`;
      const bucket = cells.get(key);
      if (bucket !== undefined) bucket.push(entry);
      else cells.set(key, [entry]);
    }
    for (let i: number = 0; i < landed.length; ++i) {
      const middle: IAutoMovieVector3 = landed[i]![0];
      const cx: number = Math.floor(middle.x / radius);
      const cy: number = Math.floor(middle.y / radius);
      const cz: number = Math.floor(middle.z / radius);
      let sum: number = 0;
      for (let dx: number = -1; dx <= 1; ++dx)
        for (let dy: number = -1; dy <= 1; ++dy)
          for (let dz: number = -1; dz <= 1; ++dz) {
            const bucket = cells.get(`${cx + dx},${cy + dy},${cz + dz}`);
            if (bucket === undefined) continue;
            for (let j: number = 0; j < bucket.length; ++j) {
              if (distance(bucket[j]![0], middle) <= radius)
                sum += bucket[j]![1];
            }
          }
      if (sum > fullest) fullest = sum;
    }
  }
  return Math.max(
    radius,
    powBinary64((4 * fullest) / (Math.PI * slope), 1 / 3),
  );
}

/** The depth in the middle of a round cap. */
function peakOf(volume: number, radius: number): number {
  return (2 * volume) / (Math.PI * (radius * radius));
}

function sumOf(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

/** The box that holds one point alone. */
function pointSpan({ x, y, z }: IAutoMovieVector3): ISpan {
  return { least: [x, y, z], most: [x, y, z] };
}

/** The box around a round place with the edges that show its rim. */
function around(
  { x, y, z }: IAutoMovieVector3,
  radius: number,
): { readonly span: ISpan; readonly size: number } {
  return {
    span: {
      least: [x - radius, y - radius, z - radius],
      most: [x + radius, y + radius, z + radius],
    },
    size: 2 * radius / EDGES_ACROSS,
  };
}

/** First index in sorted `values` strictly greater than `target`, or `values.length`. */
function upperBound(values: readonly number[], target: number): number {
  let lo: number = 0;
  let hi: number = values.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >> 1;
    if (values[mid]! <= target) lo = mid + 1;
    else hi = mid;
  }
  return lo;
}

/** Number of the last entry of a sorted row array up to `row`, `-1` before the first one. */
function lastAtTyped(rows: Int32Array, row: number): number {
  let low: number = 0;
  let high: number = rows.length;
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (rows[middle]! <= row) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
