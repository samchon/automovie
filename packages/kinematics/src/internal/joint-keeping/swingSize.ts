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
  let at: AutoMovieGeometryRigRoomOperations.ISwingShare = swingOf(
    ball,
    bounds,
    x,
    y,
  );
  if (ball.border === undefined)
    return { size: at.share, slope: at.slopes[0] ?? { x: 0, y: 0 } };
  const distance = AutoMovieGeometryMath.hypot(x, y);
  let shrunk: number = 1;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const slope = at.slopes[0];
    const along: number = slope === undefined ? 0 : slope.x * x + slope.y * y;
    if (!(along > 0)) break;
    const next: number = shrunk + (1 - at.share) / along;
    if (!(next > 0) || next === shrunk || next * distance > 180) break;
    shrunk = next;
    at = swingOf(ball, bounds, x * shrunk, y * shrunk);
    if (Math.abs(at.share - 1) <= CLOSE) break;
  }
  // A ray towards an offset pole first loses share, then gains it on the
  // far side. A zero or negative derivative there is not a stop. Bracket
  // the border in degrees so even a tiny swing has the same resolution.
  if (Math.abs(at.share - 1) > CLOSE) {
    const dx = x / distance;
    const dy = y / distance;
    const onRay = (degrees: number) => swingOf(
      ball,
      bounds,
      degrees * dx,
      degrees * dy,
    );
    const inside = (degrees: number): boolean => onRay(degrees).share <= 1;
    const high = at.share > 1 ? shrunk * distance : 180;
    if (inside(0) && !inside(high)) {
      const { value } = AutoMovieGeometryMath.bracketedRootSearch(
        (degrees) => onRay(degrees).share - 1,
        0,
        high,
        CLOSE,
      );
      const edge = typeof value === "number"
        ? value
        : AutoMovieGeometryMath.bracketedBisection(
            inside,
            0,
            high,
            CLOSE,
            "lower",
          );
      if (edge > 0) {
        shrunk = edge / distance;
        at = onRay(edge);
      }
    } else {
      // No outward crossing is established. Preserve the actual reading
      // rather than inferring a border at the current swing.
      const own = swingOf(ball, bounds, x, y);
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

/** Share within which a swing stands at the border. */
const CLOSE: number = 1e-10;

/** Size of a swing, with its change for one degree of each number. */
interface ISwingSize {
  readonly size: number;
  readonly slope: { readonly x: number; readonly y: number };
}
