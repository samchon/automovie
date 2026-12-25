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
    const [a, b]: readonly number[] = [divided.middles[2 * i]!, divided.middles[2 * i + 1]!];
    const sum: readonly number[] = [0, 1, 2].map(
      (axis) => outward[3 * a! + axis]! + outward[3 * b! + axis]!,
    );
    const length: number = Math.sqrt(sum[0]! ** 2 + sum[1]! ** 2 + sum[2]! ** 2);
    for (const axis of [0, 1, 2])
      outward[3 * (positions.length / 3 + i) + axis] = length > 0 ? sum[axis]! / length : outward[3 * a! + axis]!;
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

  const value: AutoMovieGeometrySurfaceMarks.IPrepared = {
    middles: divided.middles,
    indices: divided.indices,
    moved,
    read: (second) => {
      const next: number = seconds.findIndex((one) => one > second);
      const row: number = next < 0 ? seconds.length - 1 : next - 1;
      if (row < 0) return new Float32Array(moved.length);
      const share: number = next < 0 ? 0 : (second - seconds[row]!) / (seconds[next]! - seconds[row]!);
      return Float32Array.from(tracks, ({ depths, highest }) => {
        const now: number = (1 - share) * (depths.get(row) ?? 0) + share * (depths.get(row + 1) ?? 0);
        const past: number = highest.filter(([at]) => at <= row).at(-1)?.[1] ?? 0;
        return Math.max(now, keeps * Math.max(now, past));
      });
    },
  };
  return errors.length === 0
    ? { success: true, value }
    : { success: false, value, errors };
}

/** What is known of one corner over the rows. */
interface ITrack {
  readonly depths: ReadonlyMap<number, number>;

  /** The rows at which the corner lay deeper than ever before, with the depth. */
  readonly highest: readonly (readonly [row: number, depth: number])[];
}

function trackOf(depths: ReadonlyMap<number, number>): ITrack {
  const highest: (readonly [number, number])[] = [];
  for (const [row, depth] of [...depths].sort(([a], [b]) => a - b))
    if (depth > (highest.at(-1)?.[1] ?? 0)) highest.push([row, depth]);
  return { depths, highest };
}
