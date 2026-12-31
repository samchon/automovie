import type { AutoMovieGeometryVesselContents } from "../../space/AutoMovieGeometryVesselContents";
import { ceilLog2Binary64 } from "../binary64/binary64Operations/ceilLog2Binary64";
import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";
import { powerOfTwo } from "../binary64/binary64Operations/powerOfTwo";
import { streamProduct } from "./streamProduct";
import { streamSegments } from "./streamSegments";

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
  if (flow <= 0 || falls <= 0) return [];
  const { x: gx, y: gy, z: gz } = gravity;
  if (gx === 0 && gy === 0 && gz === 0) return [];
  const { x: vx, y: vy, z: vz } = velocity;
  const { x: x0, y: y0, z: z0 } = from;
  const { count: segments, transverse, flight } = streamSegments(
    vx, vy, vz, gx, gy, gz, falls, chordError,
    DEFAULT_RELATIVE_SAGITTA, DEFAULT_MAX_SEGMENTS, MAX_SEGMENTS,
  );
  const { pull, gravityPower, fall, fallPower, down, speedPower, time, timePower } = flight;
  // Choose an even speed exponent so the square root in the continuity
  // radius can be converted back without first overflowing the speed.
  const fastest: number = Math.max(Math.abs(vx), Math.abs(vy), Math.abs(vz));
  const unit: number = 2 * Math.floor(Math.max(
    fastest === 0 ? -Infinity : ceilLog2Binary64(fastest),
    (gravityPower + fallPower) / 2,
  ) / 2);
  const speedRoot: number = powerOfTwo(unit / 2);
  function component(launch: number, acceleration: number, across: number | undefined) {
    // Use the known end drop for perpendicular and returning streams.
    // The return term is zero at both ends and peaks at a quarter of dT.
    const linear: number = streamProduct(across ?? launch, time, timePower);
    const quadratic: number = transverse !== undefined || down === 0
      ? streamProduct(acceleration, fall / pull, fallPower - gravityPower)
      : streamProduct(acceleration, time * time * 0.5, 2 * timePower);
    const returning: number = transverse === undefined || segments === 1 ? 0 :
      streamProduct(acceleration, down * time / (4 * pull), speedPower + timePower - gravityPower);
    // Each coefficient is a displacement. Infinite terms would otherwise
    // turn a zero share or a cancellation into a non-numeric station.
    if (Math.abs(linear) === Infinity || Math.abs(quadratic) === Infinity ||
        Math.abs(returning) === Infinity)
      throw new RangeError("Stream displacement exceeds the binary64 range.");
    return {
      linear, quadratic, returning,
      speed: streamProduct(across ?? launch, 1, -unit),
      change: transverse === undefined ? streamProduct(acceleration, time, timePower - unit) : 0,
    };
  }
  const x = component(vx, gx, transverse?.x);
  const y = component(vy, gy, transverse?.y);
  const z = component(vz, gz, transverse?.z);
  const parallel: number = transverse === undefined ? 0 : streamProduct(down, 1, speedPower - unit);
  const average: number = transverse === undefined ? 0 : streamProduct(fall, 1 / time, fallPower - timePower - unit);
  const cap: number | undefined = maxRadius !== undefined && maxRadius > 0
    ? maxRadius
    : undefined;
  const radiusFactor: number = Math.sqrt(flow) / Math.sqrt(Math.PI);
  const minimumRoot: number = cap === undefined ? Math.sqrt(DEFAULT_MIN_SPEED) : 0;
  const stations: AutoMovieGeometryVesselContents.IStreamPlace[] =
    new Array(segments + 1);
  for (let i: number = 0; i <= segments; ++i) {
    const share: number = i / segments;
    const speed: number = transverse
      ? hypotBinary64(x.speed, y.speed, z.speed, parallel * (1 - 2 * share) + 2 * share * average)
      : hypotBinary64(x.speed + x.change * share, y.speed + y.change * share, z.speed + z.change * share);
    // The launch and the midpoint of a return can be arbitrarily slower
    // than the peak. Restore their own units if the common scale loses bits.
    let root: number = speedRoot * Math.sqrt(speed);
    if (speed < TINY_SPEED && unit > 0) {
      if (i === 0) root = Math.sqrt(hypotBinary64(vx, vy, vz));
      else if (transverse && 2 * i === segments)
        root = Math.sqrt(hypotBinary64(
          transverse.x, transverse.y, transverse.z,
          streamProduct(fall, 1 / time, fallPower - timePower),
        ));
    }
    const square: number = share * share;
    const returning: number = 4 * share * (1 - share);
    stations[i] = {
      place: {
        x: x0 + (x.linear * share + x.quadratic * square + x.returning * returning),
        y: y0 + (y.linear * share + y.quadratic * square + y.returning * returning),
        z: z0 + (z.linear * share + z.quadratic * square + z.returning * returning),
      },
      radius: cap === undefined
        ? radiusFactor / Math.max(minimumRoot, root)
        : root === 0 ? cap : Math.min(cap, radiusFactor / root),
    };
  }
  return stations;
}

/**
 * Most chords of a stream whose chord error is not stated.
 *
 * The default error is relative to the net fall, while a stream that is thrown up travels much farther.
 * There this many chords miss the curve by `|g| T^2 / (8 * 1024^2)`, less than a millionth of its rise.
 */
const DEFAULT_MAX_SEGMENTS: number = 1024;

/**
 * Most chords of a stream whose chord error is stated.
 *
 * A fall from rest reaches it at an error of `falls / 2^46`. More would exhaust the memory of an ordinary
 * process, so such an error is refused and never missed silently.
 */
const MAX_SEGMENTS: number = 1 << 22;

/**
 * Fallback minimum stream speed in metres per second used only when the caller omits
 * `maxRadius`, preventing a singular infinite radius at a zero-velocity stagnation point.
 */
const DEFAULT_MIN_SPEED: number = 0.1;

/** Keep the speed away from subnormal rounding on its common scale. */
const TINY_SPEED: number = powerOfTwo(-1021);
