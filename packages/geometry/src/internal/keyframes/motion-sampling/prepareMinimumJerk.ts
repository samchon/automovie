import type { IAutoMovieMinimumJerk } from "@automovie/interface";

import type {
  AutoMovieGeometryMotionSampling,
} from "../../../motion/interpolation/AutoMovieGeometryMotionSampling";
import { smootherstep } from "../../unit-step/smootherstep";
import { smootherstepAcceleration } from "../../unit-step/smootherstepAcceleration";

/**
 * Prepare the minimum-jerk normalized profile and its first two derivatives:
 * the share of a point-to-point movement completed at normalized time `u`.
 *
 * Flash and Hogan (1985, J. Neurosci. 5:1688) showed that unconstrained
 * point-to-point arm movements follow the trajectory minimizing integrated
 * squared jerk, which for rest-to-rest motion is the quintic `s(u) = 10 u^3 -
 * 15 u^4 + 6 u^5`: zero velocity and acceleration at both ends and a
 * bell-shaped speed profile peaking at `u = 0.5` with 1.875 times the mean
 * speed. Outside `[0, 1]` the profile holds its end value with zero
 * derivatives, so a sum of units can be evaluated at any time.
 *
 * Derivatives are with respect to `u`; divide the first by the duration and
 * the second by its square for seconds. share reads only the displacement
 * fraction and rate only the first derivative, with identical admission,
 * endpoint clipping and the selected polynomial arithmetic, without the
 * unused fields or a profile record. The position uses `s(u) = 1 - s(1 - u)`
 * above one half to keep the share in [0, 1] even at representable times
 * immediately before the endpoint.
 *
 * @returns The readers of a normalized time; outside [0, 1] the profile holds
 *   an end.
 */
export function prepareMinimumJerk(): AutoMovieGeometryMotionSampling.IMinimumJerk {
  return { profile, share, rate };
}

// Share-only users (including the former quintic envelope) and full profile
// readers use the same stateless polynomial without allocating derivatives.
function share(u: number): number {
  if (u <= 0) return 0;
  if (u >= 1) return 1;
  return u > 0.5 ? 1 - smootherstep(1 - u) : smootherstep(u);
}

// Expanded, not `smootherstepRate`: beside the endpoint one rounding of the
// share moves its inverse by more than `prepareMinimumJerkTime` is held to, so
// the Newton path there depends on the bits of this slope.
function rate(u: number): number {
  if (u <= 0 || u >= 1) return 0;
  const u2: number = u * u;
  return 30 * u2 * (1 - 2 * u + u2);
}

function profile(u: number): IAutoMovieMinimumJerk.IProfile {
  if (u <= 0) return { s: 0, ds: 0, dds: 0 };
  if (u >= 1) return { s: 1, ds: 0, dds: 0 };
  return {
    s: share(u),
    ds: rate(u),
    dds: smootherstepAcceleration(u),
  };
}
