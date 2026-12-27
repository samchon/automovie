import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { squareOf } from "../scalar-arithmetic/squareOf";

/**
 * Default relative parabolic chord sagitta (`falls / 1024`): for a drop from rest over
 * `falls` metres (`g * T^2 / 2 = falls`), the exact parabolic midpoint error
 * `g * (T / N)^2 / 8 = falls / (4 * N^2)` meets `falls / 1024` at `N = 16` segments
 * (`17` stations), keeping chord error below 0.1 % of the fall height at every scale.
 */
const DEFAULT_RELATIVE_SAGITTA: number = 1 / 1024;

/**
 * Sample a steady ballistic stream under uniform gravity until it has fallen `falls` metres.
 *
 * The centreline follows exact free-fall kinematics `p(t) = from + velocity * t + 0.5 * gravity * t^2`
 * and the cross-section radius follows incompressible steady continuity
 * `pi * r(t)^2 * |v(t)| = flow`, clamped by `maxRadius` (or `DEFAULT_MIN_SPEED` when omitted).
 * Returns an empty array when `flow <= 0`, `falls <= 0`, or `|gravity| === 0`.
 *
 * @reference G. K. Batchelor, *An Introduction to Fluid Dynamics* (Cambridge University Press, 1967), §2.1 (continuity equation)
 */
export function throwStream({
  from,
  velocity,
  gravity,
  flow,
  falls,
  chordError,
  maxRadius,
}: AutoMovieGeometryVesselContents.IStream): readonly AutoMovieGeometryVesselContents.IStreamPlace[] {
  const pull: number = Math.sqrt(
    gravity.x * gravity.x + gravity.y * gravity.y + gravity.z * gravity.z,
  );
  if (flow <= 0 || falls <= 0 || pull === 0) return [];
  const down: number =
    (velocity.x * gravity.x + velocity.y * gravity.y + velocity.z * gravity.z) /
    pull;
  const lasts: number = (Math.sqrt(down * down + 2 * pull * falls) -
    down) /
    pull;
  const sagittaLimit: number =
    chordError !== undefined && chordError > 0
      ? chordError
      : falls * DEFAULT_RELATIVE_SAGITTA;
  // Exact parabolic chord midpoint sagitta over interval dt = lasts / N is (pull * lasts^2) / (8 * N^2).
  const rawSegments: number = Math.ceil(
    Math.sqrt((pull * lasts * lasts) / (8 * sagittaLimit)),
  );
  const segments: number = Math.max(
    1,
    rawSegments <= MAX_SEGMENTS ? rawSegments : MAX_SEGMENTS,
  );
  const minSpeed: number =
    maxRadius !== undefined && maxRadius > 0
      ? flow / (Math.PI * maxRadius * maxRadius)
      : DEFAULT_MIN_SPEED;
  return Array.from({ length: segments + 1 }, (_, index) => {
    const second: number = (lasts * index) / segments;
    const [place, speed]: readonly IAutoMovieVector3[] = [
      [1, second, (second * second) / 2],
      [0, 1, second],
    ].map(([at, way, fall]) => ({
      x: at! * from.x + way! * velocity.x + fall! * gravity.x,
      y: at! * from.y + way! * velocity.y + fall! * gravity.y,
      z: at! * from.z + way! * velocity.z + fall! * gravity.z,
    }));
    const fast: number = Math.max(
      minSpeed,
      Math.sqrt(squareOf(speed!.x) + squareOf(speed!.y) + squareOf(speed!.z)),
    );
    return { place: place!, radius: Math.sqrt(flow / (Math.PI * fast)) };
  });
}

/**
 * Upper bound on uniform parabolic sample segments (`1024` segments = `1025` stations),
 * preventing unbounded allocation when a caller supplies an arbitrarily tiny `chordError`.
 * When reached, `N = MAX_SEGMENTS` uniform stations are returned.
 */
const MAX_SEGMENTS: number = 1024;

/**
 * Fallback minimum stream speed in metres per second used only when the caller omits
 * `maxRadius`, preventing a singular infinite radius at a zero-velocity stagnation point.
 */
const DEFAULT_MIN_SPEED: number = 0.1;
