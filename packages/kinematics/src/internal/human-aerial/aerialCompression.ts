import { poseCurve } from "../human-action/poseCurve";
import type { aerialFoot } from "./aerialFoot";

interface IProps {
  readonly feet: readonly NonNullable<ReturnType<typeof aerialFoot>>[];
  /** Film seconds of the stance. */
  readonly start: number;
  readonly end: number;
  /** Metres per second of the body, upward at the end of a push and downward as it lands. */
  readonly speed: number;
  /** Metres per second along the body's heading. */
  readonly forward: number;
  /** Knee flexion in degrees that a push goes down to, and that a landing stays above. */
  readonly depth?: number;
  /** What a push without a depth prefers, and what it never passes, degrees. */
  readonly stroke?: { readonly preferred: number; readonly maximum: number };
  /** The push, null for a landing. */
  readonly push: {
    /** Film second of the authored lowest point. */
    readonly low?: number;
    /** Whether the body arrives with the level velocity that it keeps. */
    readonly running: boolean;
    /** Whether the body gains its level velocity on the way up alone. */
    readonly extensionOnly: boolean;
    /** Whether the launch goes straight up. */
    readonly vertical: boolean;
  } | null;
}

/**
 * How far and how fast the hips sink under a push or a landing.
 *
 * Drake a09e1934 common/trajectories/piecewise_polynomial.cc:942-982,
 * test/piecewise_polynomial_test.cc:277-300. The cubic returning to its
 * original height from incoming speed v with final speed zero drops
 * v T u (1-u)^2. Its maximum is 4 v T / 27 at u = 1/3. Reverse for push.
 * A prescribed depth splits that curve into two monotone Hermite spans.
 */
export function aerialCompression({ feet, start, end, speed, forward, depth: angle, stroke, push }: IProps) {
  const span: number = end - start;
  const moving: number = Math.max(0, speed);
  const natural: number = moving * span * (4 / 27);
  const fraction: number = push?.low === undefined ? 2 / 3 : (push.low - start) / span;
  const share: number = push && !push.extensionOnly ? (push.running ? fraction : fraction ** 2) : 0;
  const capacity = (degrees?: number) => Math.min(...feet.map((foot) =>
    foot.compression(Math.min(degrees ?? 180, foot.knee ?? 180), share)));
  const preferred = stroke ? capacity(stroke.preferred) : 0;
  // The required stroke may exceed the preferred crouch. A fixed push
  // reaches its prescribed angle, while a landing only uses what it needs.
  let depth = push && angle !== undefined ? capacity(angle)
    : stroke && natural <= preferred ? preferred : Math.min(natural, capacity(angle ?? stroke?.maximum));
  const lowPoints = !push || push.extensionOnly || push.vertical
    ? feet.flatMap((foot) => foot.lowPoint(depth, push ? angle : undefined) ?? []) : [];
  const back: number = Math.max(0, ...lowPoints.map((point) => point.back));
  // A sole that an ankle holds flat at no depth at all has already let the heel rise.
  for (const point of lowPoints) if (point.depth > 0) depth = Math.min(depth, point.depth);
  let lowest: number;
  if (push) {
    // A vertical launch has no horizontal drive interval to preserve. If
    // the stroke binds, reverse the constant-deceleration landing law
    // (distance = mean speed * time). Never move an authored low point.
    lowest = push.low ?? start + span * fraction;
    if (push.low === undefined && push.vertical && depth > 0) lowest = Math.max(lowest, end - (2 * depth) / moving);
    // The extension from rest to the launch speed takes at least the way of
    // the cubic that never turns back. The knees go down as far as that.
    depth = Math.max(depth, (moving * (end - lowest)) / 3);
  } else {
    // The middle derivative control has sign 3 depth / duration - speed.
    // If the cap binds on arrival shorten braking before rising to rest.
    let brake: number = moving > 0 && depth > 0 ? Math.min(span / 3, (2 * depth) / moving) : span / 3;
    for (const point of lowPoints) {
      // The arrival Hermite's first control point must stay behind the
      // tangent to the thigh circle at maximum ankle flexion.
      const rate = forward + moving * point.slope;
      const room = 3 * (point.depth * point.slope - point.back);
      if (rate > 0 && room > 0) brake = Math.min(brake, room / rate);
    }
    lowest = start + brake;
    depth = Math.max(depth, (moving * brake) / 3);
  }
  const curve = poseCurve([
    { second: start, value: 0, velocity: push ? 0 : -speed },
    { second: lowest, value: -depth, velocity: 0 },
    { second: end, value: 0, velocity: push ? speed : 0 },
  ]);
  return { lowest, depth, curve, back };
}
