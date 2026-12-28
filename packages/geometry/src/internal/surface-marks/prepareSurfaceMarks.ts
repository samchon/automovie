import type {
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";
import { missGeometry } from "../geometry-result/missGeometry";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3/subtract";
import type { ICorners } from "./ICorners";
import type { INearSolid } from "./INearSolid";
import { depthAlong } from "./depthAlong";
import { divideNear } from "./divideNear";
import { joinSpans } from "./joinSpans";
import { listNearSolids } from "./listNearSolids";
import { prepareCorners } from "./prepareCorners";
import { readCorner } from "./readCorner";
import { spanPoints } from "./spanPoints";

/** Divide a surface where solids press on it, and note the depth of each corner at each second. */
export function prepareSurfaceMarks({
  positions,
  normals,
  indices,
  seconds,
  presses,
  greatest,
  keeps,
}: AutoMovieGeometrySurfaceMarks.IProps): IAutoMovieResult<
  AutoMovieGeometrySurfaceMarks.IPrepared,
  IAutoMovieGeometryError,
  AutoMovieGeometrySurfaceMarks.IPrepared
> {
  const errors: IAutoMovieGeometryError[] = [];
  const near: readonly INearSolid[] = listNearSolids(
    presses,
    spanPoints(positions),
    (error) => void errors.push(error),
  );
  const divided: ReturnType<typeof divideNear> = divideNear(
    positions,
    indices,
    joinSpans(near),
  );
  if (!divided.whole)
    errors.push(missGeometry("surface", "The surface has too many triangles, so its dents are drawn coarser than what presses.", {
      path: "$input.presses", value: divided.indices.length / 3, expected: "Fewer places that are pressed",
      fix: "Divide the surface into several, or shorten the time in which it is seen.",
    }));
  const count: number = divided.positions.length / 3;
  const outward: Float64Array = new Float64Array(3 * count);
  outward.set(Array.from(normals));
  for (let i: number = 0; 2 * i < divided.middles.length; ++i) {
    const a: number = divided.middles[2 * i]!;
    const b: number = divided.middles[2 * i + 1]!;
    const sx: number = outward[3 * a]! + outward[3 * b]!;
    const sy: number = outward[3 * a + 1]! + outward[3 * b + 1]!;
    const sz: number = outward[3 * a + 2]! + outward[3 * b + 2]!;
    const length: number = Math.sqrt(sx * sx + sy * sy + sz * sz);
    const dst: number = 3 * (positions.length / 3 + i);
    if (length > 0) {
      outward[dst] = sx / length;
      outward[dst + 1] = sy / length;
      outward[dst + 2] = sz / length;
    } else {
      outward[dst] = outward[3 * a]!;
      outward[dst + 1] = outward[3 * a + 1]!;
      outward[dst + 2] = outward[3 * a + 2]!;
    }
  }

  /** The greatest depth of each corner in each row in which it is pressed. */
  const rows: Map<number, Map<number, number>> = new Map();
  const corners: ICorners = prepareCorners(divided.positions);
  for (const { body, place, row, span } of near) {
    const back: IAutoMovieQuaternion = inverse(place.rotation);
    corners.within(span, greatest, (corner, point) => {
      const depth: number = depthAlong(
        body,
        rotateVector(back, subtract(point, place.position)),
        rotateVector(back, readCorner(outward, corner)),
        greatest,
      );
      if (depth === 0) return;
      const own: Map<number, number> = rows.get(corner) ?? new Map();
      rows.set(corner, own);
      own.set(row, Math.max(own.get(row) ?? 0, depth));
    });
  }
  const moved: Uint32Array = Uint32Array.from(
    [...rows.keys()].sort((a, b) => a - b),
  );
  const tracks: readonly ITrack[] = Array.from(moved, (corner) =>
    trackOf(rows.get(corner)!),
  );
  const secondCount: number = seconds.length;

  const value: AutoMovieGeometrySurfaceMarks.IPrepared = {
    middles: divided.middles,
    indices: divided.indices,
    moved,
    read: (second) => {
      const out: Float32Array = new Float32Array(moved.length);
      if (secondCount === 0) return out;
      const next: number = upperBound(seconds, second);
      const row: number = next >= secondCount ? secondCount - 1 : next - 1;
      if (row < 0) return out;
      const share: number =
        next >= secondCount
          ? 0
          : (second - seconds[row]!) / (seconds[next]! - seconds[row]!);
      const oneMinusShare: number = 1 - share;
      for (let i: number = 0; i < tracks.length; ++i) {
        const { rows: trackRows, values: trackValues, prefixMax } = tracks[i]!;
        const idx: number = lastRowAt(trackRows, row);
        const d0: number =
          idx >= 0 && trackRows[idx] === row ? trackValues[idx]! : 0;
        const d1: number =
          share > 0 && idx + 1 < trackRows.length && trackRows[idx + 1] === row + 1
            ? trackValues[idx + 1]!
            : 0;
        const now: number = oneMinusShare * d0 + share * d1;
        const past: number = idx >= 0 ? prefixMax[idx]! : 0;
        const kept: number = keeps * (now > past ? now : past);
        out[i] = now > kept ? now : kept;
      }
      return out;
    },
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** What is known of one corner over the rows, stored in flat typed arrays for one O(log M) lookup per frame. */
interface ITrack {
  /** Sorted row indices at which this corner was pressed. */
  readonly rows: Int32Array;

  /** Press depth at each entry of `rows`. */
  readonly values: Float64Array;

  /** Running maximum depth over `0..i` for each entry of `rows`. */
  readonly prefixMax: Float64Array;
}

function trackOf(depths: ReadonlyMap<number, number>): ITrack {
  const sorted = [...depths].sort(([a], [b]) => a - b);
  const length: number = sorted.length;
  const rows: Int32Array = new Int32Array(length);
  const values: Float64Array = new Float64Array(length);
  const prefixMax: Float64Array = new Float64Array(length);
  let peak: number = 0;
  for (let i: number = 0; i < length; ++i) {
    const [row, depth] = sorted[i]!;
    rows[i] = row;
    values[i] = depth;
    if (depth > peak) peak = depth;
    prefixMax[i] = peak;
  }
  return { rows, values, prefixMax };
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

/** Last index in sorted `rows` with `rows[index] <= row`, or `-1`. */
function lastRowAt(rows: Int32Array, row: number): number {
  let lo: number = 0;
  let hi: number = rows.length;
  while (lo < hi) {
    const mid: number = (lo + hi) >> 1;
    if (rows[mid]! <= row) lo = mid + 1;
    else hi = mid;
  }
  return lo - 1;
}
