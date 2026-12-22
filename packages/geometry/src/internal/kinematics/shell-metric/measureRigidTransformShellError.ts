import type {
  IAutoMovieQuaternion,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { multiply } from "../../rotation/quaternion/multiply";
import { normalize } from "../../rotation/quaternion/normalize";

/**
 * Compute the exact maximum Euclidean displacement (metres) between two rigid
 * transforms over the entire object-space sphere of radius `shellRadius`.
 *
 * Given `p` on the sphere `||p|| = r`, `error(p) = ||(R1 R0^-1 - I) q + dt||`
 * with `q = R0 p` (`||q|| = r`). Decomposing `dt = t1 - t0` parallel and
 * orthogonal to the rotation axis `u` of `R1 R0^-1` yields the exact closed-form
 * supremum `hypot(dt · u, ||dt_perp|| + 2 r sin(theta / 2))`, evaluating
 * `sin(theta / 2) = ||qDelta.xyz||` directly to avoid `sqrt(1 - dot^2)`
 * cancellation at tiny angles.
 *
 * Source: `nfrechette/acl@8cd67970a1` (MIT),
 * `includes/acl/compression/transform_metrics.h:162-212`.
 */
export function measureRigidTransformShellError(
  exact: IAutoMovieRigidTransform,
  candidate: IAutoMovieRigidTransform,
  shellRadius: number,
): number {
  if (shellRadius < 0)
    throw new RangeError("Shell radius must be nonnegative.");
  const dtx: number = candidate.position.x - exact.position.x;
  const dty: number = candidate.position.y - exact.position.y;
  const dtz: number = candidate.position.z - exact.position.z;
  if (shellRadius === 0) return Math.hypot(dtx, dty, dtz);

  const q0: IAutoMovieQuaternion = normalize(exact.rotation);
  const q1: IAutoMovieQuaternion = normalize(candidate.rotation);
  // World-frame delta rotation R1 * R0^-1 in column-vector Hamilton convention.
  const qDelta: IAutoMovieQuaternion = multiply(q1, {
    x: -q0.x,
    y: -q0.y,
    z: -q0.z,
    w: q0.w,
  });
  const sinHalf: number = Math.hypot(qDelta.x, qDelta.y, qDelta.z);
  if (sinHalf === 0) return Math.hypot(dtx, dty, dtz);

  const ux: number = qDelta.x / sinHalf;
  const uy: number = qDelta.y / sinHalf;
  const uz: number = qDelta.z / sinHalf;
  const alongAxis: number = dtx * ux + dty * uy + dtz * uz;
  const dtLenSq: number = dtx * dtx + dty * dty + dtz * dtz;
  const perpSq: number = Math.max(0, dtLenSq - alongAxis * alongAxis);
  const innerSide: number = Math.sqrt(perpSq) + 2 * sinHalf * shellRadius;
  return Math.hypot(alongAxis, innerSide);
}
