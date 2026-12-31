import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { INearRay } from "./INearRay";

/**
 * Take a rounded line into a frame and carry the bound of its error.
 *
 * @param identity Whether the frame has no turn.
 * @returns Undefined where the sizes or the quaternion leave no such bound.
 */
export function nearRayInFrame(
  { from, along, fromError, alongError }: INearRay,
  { position: p, rotation: q }: IAutoMovieRigidTransform,
  identity: boolean,
): INearRay | undefined {
  const at: IAutoMovieVector3 = { x: from.x - p.x, y: from.y - p.y, z: from.z - p.z };
  const away: number = greatest(at);
  const speed: number = greatest(along);
  if (Math.max(away, speed) >= 1e150) return undefined;
  const atError: number = fromError + Number.EPSILON * away;
  if (identity) return { from: at, along, fromError: atError, alongError };
  const norm: number = q.x * q.x + q.y * q.y + q.z * q.z + q.w * q.w;
  if (norm < 1 / 2 || norm > 2) return undefined;
  return {
    from: turnBack(q, norm, at),
    along: turnBack(q, norm, along),
    fromError: turnedError(away, atError),
    alongError: turnedError(speed, alongError),
  };
}

function greatest({ x, y, z }: IAutoMovieVector3): number {
  return Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
}

/**
 * The greatest error of a turned coordinate.
 *
 * The terms of `turnBack` add up to at most six times the greatest input coordinate, and
 * each passes at most ten roundings of half an epsilon. A turn makes no coordinate's
 * error longer than sqrt(3) < 2 times the greatest input error.
 */
function turnedError(size: number, error: number): number {
  return 2 * error + 32 * (Number.EPSILON * size + Number.MIN_VALUE);
}

/** Turn a vector by the conjugate of a quaternion over its squared norm. */
function turnBack(
  q: IAutoMovieQuaternion,
  norm: number,
  v: IAutoMovieVector3,
): IAutoMovieVector3 {
  const x: number = -q.x, y: number = -q.y, z: number = -q.z, w: number = q.w;
  const u: number = 2 * (y * v.z - z * v.y);
  const s: number = 2 * (z * v.x - x * v.z);
  const t: number = 2 * (x * v.y - y * v.x);
  return {
    x: v.x + (w * u + (y * t - z * s)) / norm,
    y: v.y + (w * s + (z * u - x * t)) / norm,
    z: v.z + (w * t + (x * s - y * u)) / norm,
  };
}
