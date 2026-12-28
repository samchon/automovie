import {
  AutoMovieGeometryMath,
  AutoMovieGeometryRigRoomOperations,
} from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

const { swingOf } = AutoMovieGeometryRigRoomOperations;

/**
 * Measure a swing by the one at the border in the same direction from the middle.
 *
 * It is 0 in the middle, 1 at the border and grows evenly along each direction. Without a measured border it is
 * the share of the way. The share of a measured one counts from its pole, which need not be the middle, so the
 * swing at the border is searched along the direction.
 */
export function swingSize(
  ball: IAutoMovieRigJointBall,
  bounds: AutoMovieGeometryRigRoomOperations.ISwingBounds,
  x: number,
  y: number,
): ISwingSize {
  if (x === 0 && y === 0) return { size: 0, slope: { x: 0, y: 0 } };
  const own: AutoMovieGeometryRigRoomOperations.ISwingShare = swingOf(
    ball,
    bounds,
    x,
    y,
  );
  if (ball.border === undefined)
    return { size: own.share, slope: own.slopes[0] ?? { x: 0, y: 0 } };
  const distance = AutoMovieGeometryMath.hypot(x, y);
  let at: AutoMovieGeometryRigRoomOperations.ISwingShare = own;
  let shrunk: number = 1;
  // Track the tightest certified inward (share <= 1) and outward (share > 1)
  // distances seen along the ray so an offset-pole fallback reuses them directly.
  let bestLow: number = at.share <= 1 ? distance : -1;
  let bestHigh: number = at.share > 1 ? distance : 180;
  let highCertified: boolean = at.share > 1;
  for (let round: number = 0; round < ROUNDS; ++round) {
    if (Math.abs(at.share - 1) <= SHARE_CLOSE) break;
    const slope = at.slopes[0];
    const along: number = slope === undefined ? 0 : slope.x * x + slope.y * y;
    if (!(along > 0)) break;
    const next: number = shrunk + (1 - at.share) / along;
    if (!(next > 0) || next === shrunk || next * distance > 180) break;
    shrunk = next;
    const deg: number = shrunk * distance;
    at = swingOf(ball, bounds, x * shrunk, y * shrunk);
    if (at.share <= 1) {
      if (deg > bestLow) bestLow = deg;
    } else if (deg < bestHigh) {
      bestHigh = deg;
      highCertified = true;
    }
  }
  // A ray towards an offset pole first loses share, then gains it on the
  // far side. A zero or negative derivative there is not a stop. Bracket
  // the border in degrees with a degree-unit tolerance so even a tiny swing
  // keeps its resolution without reusing dimensionless share tolerance as degrees.
  if (Math.abs(at.share - 1) > SHARE_CLOSE) {
    const dx = x / distance;
    const dy = y / distance;
    let lastDeg: number = -1;
    let lastAt: AutoMovieGeometryRigRoomOperations.ISwingShare | null = null;
    const onRay = (degrees: number): AutoMovieGeometryRigRoomOperations.ISwingShare => {
      if (degrees === lastDeg && lastAt !== null) return lastAt;
      const read = swingOf(ball, bounds, degrees * dx, degrees * dy);
      lastDeg = degrees;
      lastAt = read;
      return read;
    };
    const low: number = bestLow >= 0
      ? bestLow
      : onRay(0).share <= 1
        ? 0
        : -1;
    const highOk: boolean = low >= 0 && (highCertified || onRay(bestHigh).share > 1);
    if (low >= 0 && highOk && low < bestHigh) {
      const { value } = AutoMovieGeometryMath.bracketedRootSearch(
        (degrees) => onRay(degrees).share - 1,
        low,
        bestHigh,
        DEGREE_CLOSE,
      );
      const edge = typeof value === "number"
        ? value
        : AutoMovieGeometryMath.bracketedBisection(
            (degrees) => onRay(degrees).share <= 1,
            low,
            bestHigh,
            DEGREE_CLOSE,
            "lower",
          );
      if (edge > 0) {
        shrunk = edge / distance;
        at = onRay(edge);
      }
    } else {
      // No outward crossing is established. Preserve the actual reading
      // rather than inferring a border at the current swing.
      return { size: own.share, slope: own.slopes[0] ?? { x: 0, y: 0 } };
    }
  }
  const size: number = 1 / shrunk;
  const slope = at.slopes[0] ?? { x: 0, y: 0 };
  const along: number = slope.x * x + slope.y * y;
  return along > 0
    ? {
        size,
        slope: { x: (size * slope.x) / along, y: (size * slope.y) / along },
      }
    : { size, slope: { x: 0, y: 0 } };
}

/** Rounds after which a border is as near as it gets. Each doubles the exact digits. */
const ROUNDS: number = 8;

/** Dimensionless share within which a swing stands at the border. */
const SHARE_CLOSE: number = 1e-10;

/** Degree tolerance for bracketed border search along an offset-pole ray. */
const DEGREE_CLOSE: number = 1e-8;

/** Size of a swing, with its change for one degree of each number. */
interface ISwingSize {
  readonly size: number;
  readonly slope: { readonly x: number; readonly y: number };
}
