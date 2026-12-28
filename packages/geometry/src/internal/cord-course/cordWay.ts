import type { IAutoMovieVector3 } from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { searchSorted } from "../sorted-search/searchSorted";
import type { ICordCourse } from "./ICordCourse";
import type { ICordWay } from "./ICordWay";

/**
 * Parameterize a 3D polyline by arc length from its first corner, computing its maximum
 * discrete vertex curvature and closest-point arc-length projection.
 *
 * At each corner joining adjacent segments of lengths `L1` and `L2` with unit tangents `a`
 * and `b`, half the turning angle has tangent `|b - a| / |b + a|`, giving the discrete
 * inscribed-circle curvature `4 * (|b - a| / |b + a|) / (L1 + L2)`.
 */
export function cordWay(
  { corners, closed }: Pick<ICordCourse, "corners" | "closed">,
): ICordWay {
  const segmentCount: number = closed ? corners.length : Math.max(0, corners.length - 1);
  const sides: ISide[] = [];
  for (let index: number = 0; index < segmentCount; ++index) {
    const from: IAutoMovieVector3 = corners[index]!;
    const to: IAutoMovieVector3 = corners[index + 1 === corners.length ? 0 : index + 1]!;
    const fx: number = from.x;
    const fy: number = from.y;
    const fz: number = from.z;
    const alongX: number = to.x - fx;
    const alongY: number = to.y - fy;
    const alongZ: number = to.z - fz;
    const length: number = hypotBinary64(alongX, alongY, alongZ);
    if (length > 0)
      sides.push({ index, fx, fy, fz, alongX, alongY, alongZ, length });
  }
  const starts: number[] = new Array<number>(sides.length + 1);
  starts[0] = 0;
  for (let i: number = 0; i < sides.length; ++i)
    starts[i + 1] = starts[i]! + sides[i]!.length;
  const whole: number = starts[sides.length]!;
  let bend: number = 0;
  if (sides.length > 0) {
    const first: ISide = sides[0]!;
    const firstX: number = first.alongX / first.length;
    const firstY: number = first.alongY / first.length;
    const firstZ: number = first.alongZ / first.length;
    let prevX: number = firstX;
    let prevY: number = firstY;
    let prevZ: number = firstZ;
    let prevLen: number = first.length;
    for (let i: number = 1; i < sides.length; ++i) {
      const next: ISide = sides[i]!;
      const curX: number = next.alongX / next.length;
      const curY: number = next.alongY / next.length;
      const curZ: number = next.alongZ / next.length;
      const half: number =
        hypotBinary64(curX - prevX, curY - prevY, curZ - prevZ) /
        hypotBinary64(curX + prevX, curY + prevY, curZ + prevZ);
      const kappa: number = (4 * half) / (prevLen + next.length);
      if (kappa > bend) bend = kappa;
      prevX = curX;
      prevY = curY;
      prevZ = curZ;
      prevLen = next.length;
    }
    if (closed) {
      const half: number =
        hypotBinary64(firstX - prevX, firstY - prevY, firstZ - prevZ) /
        hypotBinary64(firstX + prevX, firstY + prevY, firstZ + prevZ);
      const kappa: number = (4 * half) / (prevLen + first.length);
      if (kappa > bend) bend = kappa;
    }
  }
  const on = (way: number): number =>
    Math.min(
      sides.length - 1,
      Math.max(0, searchSorted(starts, way, "right") - 1),
    );
  return {
    length: whole,
    bend,
    side: (way: number): number => sides[on(way)]!.index,
    at: (way: number): IAutoMovieVector3 => {
      const index: number = on(way);
      const { fx, fy, fz, alongX, alongY, alongZ, length }: ISide = sides[index]!;
      const share: number = Math.min(1, (way - starts[index]!) / length);
      return {
        x: fx + alongX * share,
        y: fy + alongY * share,
        z: fz + alongZ * share,
      };
    },
    nearest: (place: IAutoMovieVector3): number => {
      const px: number = place.x;
      const py: number = place.y;
      const pz: number = place.z;
      let best: number = 0;
      let least: number = Infinity;
      // Square of `least`, or infinite where that square leaves the range.
      let leastSquare: number = Infinity;
      for (let index: number = 0; index < sides.length; ++index) {
        const { fx, fy, fz, alongX, alongY, alongZ, length }: ISide = sides[index]!;
        const share: number = Math.min(
          1,
          Math.max(
            0,
            ((px - fx) * alongX + (py - fy) * alongY + (pz - fz) * alongZ) /
              (length * length),
          ),
        );
        const x: number = px - (fx + alongX * share);
        const y: number = py - (fy + alongY * share);
        const z: number = pz - (fz + alongZ * share);
        const square: number = x * x + y * y + z * z;
        const kept: boolean = square > LEAST_SQUARE && square < MOST_SQUARE;
        if (kept && square >= leastSquare) continue;
        // Two squares can round to one distance, of which the first side keeps the place.
        const far: number = kept ? Math.sqrt(square) : hypotBinary64(x, y, z);
        if (far >= least) continue;
        least = far;
        leastSquare = far === 0 ? 0 : kept ? square : Infinity;
        best = starts[index]! + share * length;
        if (far === 0) break;
      }
      return best;
    },
  };
}

/**
 * Range in which a sum of three squares, square metres, has lost no part to underflow or overflow, so
 * that its root has the bits of `hypotBinary64`. Beyond it that function scales the parts.
 */
const LEAST_SQUARE: number = 1e-260;
const MOST_SQUARE: number = 1e300;

interface ISide {
  readonly index: number;
  readonly fx: number;
  readonly fy: number;
  readonly fz: number;
  readonly alongX: number;
  readonly alongY: number;
  readonly alongZ: number;
  readonly length: number;
}
