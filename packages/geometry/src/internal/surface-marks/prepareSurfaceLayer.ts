import type {
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceLayer } from "../../space/AutoMovieGeometrySurfaceLayer";
import { cosBinary64, powBinary64, tanBinary64 } from "../binary64/binary64Operations";
import { missGeometry } from "../geometry-result/missGeometry";
import { DEG2RAD } from "../rotation/quaternion/DEG2RAD";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { addScaled } from "../vectors/vector3/addScaled";
import { distance } from "../vectors/vector3/distance";
import { dot } from "../vectors/vector3/dot";
import { subtract } from "../vectors/vector3/subtract";
import { EDGES_ACROSS } from "./EDGES_ACROSS";
import type { INearSolid } from "./INearSolid";
import type { ISpan } from "./ISpan";
import { depthAlong } from "./depthAlong";
import { divideNear } from "./divideNear";
import { holdsPoint } from "./holdsPoint";
import { joinSpans } from "./joinSpans";
import { listNearSolids } from "./listNearSolids";
import { measureCorners } from "./measureCorners";
import { readCorner } from "./readCorner";
import { spanPoints } from "./spanPoints";
import { weldSurface } from "./weldSurface";

/** Slope from which on matter sticks to every face, degrees. */
const STICKS: number = 90;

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
  const welded: ReturnType<typeof weldSurface> = weldSurface(positions, indices);
  const slope: number = repose < STICKS ? tanBinary64(repose * DEG2RAD) : Infinity;
  const least: number = cosBinary64(repose * DEG2RAD);
  const spreads: readonly number[] = lays.map((lay) => spreadOf(lay, slope));

  // Matter stands above the surface, so what passes over it is looked for that much farther out.
  const whole: ISpan = spanPoints(welded.positions);
  const reach: number = patches.reduce((sum, { depth }) => sum + depth, 0) +
    lays.reduce((sum, { volumes }, i) => sum + peakOf(sumOf(volumes), spreads[i]!), 0);
  const near: readonly INearSolid[] = listNearSolids(
    presses,
    { least: whole.least.map((value) => value - reach), most: whole.most.map((value) => value + reach) },
    (error) => void errors.push(error),
  );
  const divided: ReturnType<typeof divideNear> = divideNear(
    welded.positions,
    welded.indices,
    joinSpans([
      ...near.map(({ span, size }) => ({
        span: { least: span.least.map((value) => value - reach), most: span.most.map((value) => value + reach) },
        size,
      })),
      ...patches.flatMap(({ within }) => (within ? [around(within.place, within.radius)] : [])),
      ...lays.flatMap(({ places, volumes }, i) =>
        places.flatMap((place, row) => (place && volumes[row]! > 0 ? [around(place, spreads[i]!)] : []))),
    ]),
  );
  if (!divided.whole)
    errors.push(missGeometry("surface", "The surface has too many triangles, so the matter over it is drawn coarser than what passes.", {
      path: "$input.presses", value: divided.indices.length / 3, expected: "Fewer places at which matter is laid or taken off",
      fix: "Divide the surface into several, or shorten the time in which it is seen.",
    }));
  const count: number = divided.positions.length / 3;
  const { normals, areas }: ReturnType<typeof measureCorners> = measureCorners(divided.positions, divided.indices);
  const at: readonly IAutoMovieVector3[] = Array.from({ length: count }, (_, corner) => readCorner(divided.positions, corner));
  const outward: readonly IAutoMovieVector3[] = at.map((_, corner) => readCorner(normals, corner));

  const depths: Float64Array = new Float64Array(count);
  let laid: number = 0;
  let taken: number = 0;
  for (const { depth, within } of patches) {
    const middle: number = within && count > 0 ? nearestTo(within.place) : -1;
    for (let corner: number = 0; corner < count; ++corner) {
      if (slope < Infinity && dot(outward[corner]!, up) < least) continue;
      if (!within) {
        depths[corner] = depths[corner]! + depth;
        continue;
      }
      const inside: number = middle < 0 ? 0 : within.radius - awayFrom(middle, corner);
      if (inside > 0) depths[corner] = depths[corner]! + Math.min(depth, inside * slope);
    }
  }

  const rows: INearSolid[][] = seconds.map(() => []);
  for (const one of near) rows[one.row]?.push(one);
  /** The rows at which the depth over a corner is another one than before. */
  const tracks: (readonly [row: number, depth: number])[][] = at.map(() => []);
  for (const [row, solids] of rows.entries()) {
    for (const [i, { places, volumes }] of lays.entries()) {
      const place: IAutoMovieVector3 | null = places[row] ?? null;
      if (place && volumes[row]! > 0 && count > 0) lay(place, volumes[row]!, spreads[i]!);
    }
    for (const { body, place, span } of solids) {
      const back: IAutoMovieQuaternion = inverse(place.rotation);
      for (let corner: number = 0; corner < count; ++corner) {
        const depth: number = depths[corner]!;
        if (depth === 0 || !holdsPoint(span, at[corner]!, depth)) continue;
        const off: number = depthAlong(
          body,
          rotateVector(back, subtract(addScaled(at[corner]!, outward[corner]!, depth), place.position)),
          rotateVector(back, outward[corner]!),
          depth,
        );
        depths[corner] = depth - off;
        taken += off * areas[corner]!;
      }
    }
    if (leaves[row]! > 0) leave(leaves[row]!);
    for (let corner: number = 0; corner < count; ++corner)
      if ((tracks[corner]!.at(-1)?.[1] ?? 0) !== depths[corner]!) tracks[corner]!.push([row, depths[corner]!]);
  }

  // Only the triangles that ever bear matter are kept.
  const numbers: Int32Array = new Int32Array(count).fill(-1);
  const corners: number[] = [];
  const kept: number[] = [];
  for (let first: number = 0; first < divided.indices.length; first += 3) {
    const triangle: readonly number[] = [0, 1, 2].map((side) => divided.indices[first + side]!);
    if (triangle.every((corner) => tracks[corner]!.length === 0)) continue;
    for (const corner of triangle) {
      if (numbers[corner]! < 0) numbers[corner] = corners.push(corner) - 1;
      kept.push(numbers[corner]!);
    }
  }
  const value: AutoMovieGeometrySurfaceLayer.IPrepared = {
    positions: Float64Array.from(corners.flatMap((corner) => [at[corner]!.x, at[corner]!.y, at[corner]!.z])),
    normals: Float64Array.from(corners.flatMap((corner) => [outward[corner]!.x, outward[corner]!.y, outward[corner]!.z])),
    indices: Uint32Array.from(kept),
    read: (second) => {
      const next: number = seconds.findIndex((one) => one > second);
      const row: number = next < 0 ? seconds.length - 1 : Math.max(0, next - 1);
      const share: number = next <= 0 ? 0 : (second - seconds[row]!) / (seconds[next]! - seconds[row]!);
      return Float32Array.from(corners, (corner) => {
        const track: readonly (readonly [number, number])[] = tracks[corner]!;
        const last: number = lastAt(track, row);
        const now: number = last < 0 ? 0 : track[last]![1];
        const then: readonly [number, number] | undefined = track[last + 1];
        return share > 0 && then?.[0] === row + 1 ? (1 - share) * now + share * then[1] : now;
      });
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
    for (let corner: number = 0; corner < count; ++corner) {
      const weight: number = 1 - (awayFrom(middle, corner) / radius) ** 2;
      if (!(weight > 0)) continue;
      weights.set(corner, weight);
      held += weight * areas[corner]!;
    }
    if (!(held > 0)) return;
    laid += volume;
    for (const [corner, weight] of weights)
      depths[corner] = depths[corner]! + (volume * weight) / held;
  }

  /** Thin the matter everywhere by the share that leaves. */
  function leave(volume: number): void {
    const held: number = depths.reduce((sum, depth, corner) => sum + depth * areas[corner]!, 0);
    if (!(held > 0)) return;
    const share: number = Math.min(1, volume / held);
    taken += share * held;
    for (let corner: number = 0; corner < count; ++corner)
      depths[corner] = depths[corner]! * (1 - share);
  }

  function nearestTo(place: IAutoMovieVector3): number {
    let best: number = 0;
    let least: number = Infinity;
    for (let corner: number = 0; corner < count; ++corner) {
      const away: number = distance(at[corner]!, place);
      if (away < least) [best, least] = [corner, away];
    }
    return best;
  }

  /** How far a corner is from the middle of a round place, never reached through the body to its far side. */
  function awayFrom(middle: number, corner: number): number {
    return dot(outward[middle]!, outward[corner]!) > 0 ? distance(at[middle]!, at[corner]!) : Infinity;
  }
}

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
  const landed: readonly (readonly [IAutoMovieVector3, number])[] = places.flatMap((place, row) =>
    (place && volumes[row]! > 0 ? [[place, volumes[row]!] as const] : []));
  const fullest: number = landed.reduce((most, [middle]) =>
    Math.max(most, landed.reduce((sum, [place, volume]) =>
      (distance(place, middle) <= radius ? sum + volume : sum), 0)), 0);
  return Math.max(radius, powBinary64((4 * fullest) / (Math.PI * slope), 1 / 3));
}

/** The depth in the middle of a round cap. */
function peakOf(volume: number, radius: number): number {
  return (2 * volume) / (Math.PI * radius ** 2);
}

function sumOf(values: readonly number[]): number {
  return values.reduce((sum, value) => sum + value, 0);
}

/** The box around a round place with the edges that show its rim. */
function around(
  { x, y, z }: IAutoMovieVector3,
  radius: number,
): { readonly span: ISpan; readonly size: number } {
  return {
    span: { least: [x - radius, y - radius, z - radius], most: [x + radius, y + radius, z + radius] },
    size: 2 * radius / EDGES_ACROSS,
  };
}

/** Number of the last entry of a track up to a row, -1 before the first one. */
function lastAt(track: readonly (readonly [number, number])[], row: number): number {
  let [low, high]: [number, number] = [0, track.length];
  while (low < high) {
    const middle: number = (low + high) >> 1;
    if (track[middle]![0] <= row) low = middle + 1;
    else high = middle;
  }
  return low - 1;
}
