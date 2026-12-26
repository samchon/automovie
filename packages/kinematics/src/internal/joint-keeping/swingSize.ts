import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type { IAutoMovieRigJointBall } from "@automovie/interface";

const { swingOf } = AutoMovieGeometryRigRoomOperations;

/** Rounds after which a border is as near as it gets. Each doubles the exact digits. */
const ROUNDS: number = 8;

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
  let at: AutoMovieGeometryRigRoomOperations.ISwingShare = swingOf(ball, bounds, x, y);
  if (ball.border === undefined) return { size: at.share, slope: at.slopes[0] ?? { x: 0, y: 0 } };
  let shrunk: number = 1;
  for (let round: number = 0; round < ROUNDS; ++round) {
    const slope = at.slopes[0];
    const along: number = slope === undefined ? 0 : slope.x * x + slope.y * y;
    if (!(along > 0)) break;
    const next: number = shrunk + (1 - at.share) / along;
    if (!(next > 0) || next === shrunk) break;
    shrunk = next;
    at = swingOf(ball, bounds, x * shrunk, y * shrunk);
    if (Math.abs(at.share - 1) <= CLOSE) break;
  }
  const size: number = 1 / shrunk;
  const slope = at.slopes[0] ?? { x: 0, y: 0 };
  const along: number = slope.x * x + slope.y * y;
  return along > 0
    ? { size, slope: { x: (size * slope.x) / along, y: (size * slope.y) / along } }
    : { size, slope: { x: 0, y: 0 } };
}

/** Share within which a swing stands at the border. */
const CLOSE: number = 1e-10;

/** Size of a swing, with its change for one degree of each number. */
interface ISwingSize {
  readonly size: number;
  readonly slope: { readonly x: number; readonly y: number };
}
