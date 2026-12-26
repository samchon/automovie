import type {
  IAutoMovieGeometryError,
  IAutoMovieQuaternion,
  IAutoMovieResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieGeometrySurfaceMarks } from "../../space/AutoMovieGeometrySurfaceMarks";
import { missGeometry } from "../geometry-result/missGeometry";
import { inverse } from "../rotation/quaternion/inverse";
import { rotateVector } from "../rotation/quaternion/rotateVector";
import { subtract } from "../vectors/vector3/subtract";
import type { INearSolid } from "./INearSolid";
import { depthAlong } from "./depthAlong";
import { divideNear } from "./divideNear";
import { holdsPoint } from "./holdsPoint";
import { joinSpans } from "./joinSpans";
import { listNearSolids } from "./listNearSolids";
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
  for (const { body, place, row, span } of near) {
    const back: IAutoMovieQuaternion = inverse(place.rotation);
    for (let corner: number = 0; corner < count; ++corner) {
      const point: IAutoMovieVector3 = readCorner(divided.positions, corner);
      if (!holdsPoint(span, point, greatest)) continue;
      const depth: number = depthAlong(
        body,
        rotateVector(back, subtract(point, place.position)),
        rotateVector(back, readCorner(outward, corner)),
        greatest,
      );
      if (depth === 0) continue;
      const own: Map<number, number> = rows.get(corner) ?? new Map();
      rows.set(corner, own);
      own.set(row, Math.max(own.get(row) ?? 0, depth));
    }
  }
  const moved: Uint32Array = Uint32Array.from([...rows.keys()].sort((a, b) => a - b));
  const tracks: readonly ITrack[] = Array.from(moved, (corner) => trackOf(rows.get(corner)!));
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
        const { depths, highestRows, highestDepths } = tracks[i]!;
        const d0: number = depths.get(row) ?? 0;
        const d1: number = share > 0 ? (depths.get(row + 1) ?? 0) : 0;
        const now: number = oneMinusShare * d0 + share * d1;
        const idx: number = lastRowAt(highestRows, row);
        const past: number = idx >= 0 ? highestDepths[idx]! : 0;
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

/** What is known of one corner over the rows, stored in flat typed arrays for O(log M) reads. */
interface ITrack {
  readonly depths: ReadonlyMap<number, number>;

  /** Sorted rows at which the corner reached a new greatest depth. */
  readonly highestRows: Int32Array;

  /** Monotonically increasing peak depth at each entry of `highestRows`. */
  readonly highestDepths: Float64Array;
}

function trackOf(depths: ReadonlyMap<number, number>): ITrack {
  const sorted = [...depths].sort(([a], [b]) => a - b);
  const rows: number[] = [];
  const peaks: number[] = [];
  let peak: number = 0;
  for (const [row, depth] of sorted) {
    if (depth > peak) {
      peak = depth;
      rows.push(row);
      peaks.push(depth);
    }
  }
  return {
    depths,
    highestRows: Int32Array.from(rows),
    highestDepths: Float64Array.from(peaks),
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
