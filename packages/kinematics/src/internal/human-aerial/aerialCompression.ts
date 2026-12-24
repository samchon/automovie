import type { IAutoMovieMotionHumanPartFlightTakeoff } from "@automovie/interface";

import { poseCurve } from "../human-action/poseCurve";
import type { aerialFoot } from "./aerialFoot";

// Drake a09e1934 common/trajectories/piecewise_polynomial.cc:942-982,
// test/piecewise_polynomial_test.cc:277-300. The cubic returning to its
// original height from incoming speed v with final speed zero drops
// v T u (1-u)^2. Its maximum is 4 v T / 27 at u = 1/3. Reverse for push.
// A prescribed depth splits that curve into two monotone Hermite spans.
export function aerialCompression(
  feet: readonly NonNullable<ReturnType<typeof aerialFoot>>[],
  start: number,
  end: number,
  speed: number,
  pushing: boolean,
  running: boolean,
  angle?: number,
  low?: number,
  extensionOnly = false,
  stroke?: IAutoMovieMotionHumanPartFlightTakeoff["props"]["stroke"],
  forward = 0,
  vertical = false,
) {
  const span: number = end - start;
  if (
    stroke &&
    (angle !== undefined ||
    !(stroke.preferred >= 0 &&
    stroke.preferred <= stroke.maximum))
  )
    return null;
  const limit: number = angle ?? stroke?.maximum ?? 130;
  if (
    !(limit >= 0 &&
    limit <= 130 &&
    span > 0 &&
    span <= Number.MAX_VALUE &&
    speed >= 0)
  )
    return null;
  const natural: number = speed * span * (4 / 27);
  const fraction: number = low === undefined ? 2 / 3 : (low - start) / span;
  const share: number = pushing && !extensionOnly
    ? running
      ? fraction
      : fraction ** 2
    : 0;
  const capacity = (degrees: number) => Math.min(
    ...feet.map((foot) => foot.compression(degrees, share)),
  );
  const preferred = stroke ? capacity(stroke.preferred) : 0;
  // The required stroke may exceed the preferred crouch. A fixed push
  // reaches its prescribed angle, while a landing only uses what it needs.
  let depth = pushing && angle !== undefined
    ? capacity(angle)
    : stroke && natural <= preferred
      ? preferred
      : Math.min(natural, capacity(limit));
  // The middle derivative control has sign 3 depth / duration - speed.
  // If the cap binds on arrival shorten braking before rising to rest.
  let brake: number = speed > 0
    ? Math.min(span / 3, 2 * depth / speed)
    : span / 3;
  let back = 0;
  if (!pushing || extensionOnly || vertical) for (const foot of feet) {
    const lowPoint = foot.lowPoint(depth, pushing ? angle : undefined);
    if (!lowPoint) continue;
    back = Math.max(back, lowPoint.back);
    depth = Math.min(depth, lowPoint.depth);
    // The arrival Hermite's first control point must stay behind the
    // tangent to the thigh circle at maximum ankle flexion.
    const rate = forward + speed * lowPoint.slope;
    if (!pushing && rate > 0)
      brake =
        Math.min(brake, 3 * (lowPoint.depth * lowPoint.slope - lowPoint.back) / rate);
  }
  // A vertical launch has no horizontal drive interval to preserve. If
  // the stroke binds, reverse the constant-deceleration landing law
  // (distance = mean speed * time). Never move an authored low point.
  const lowest: number = pushing ? (low ?? (vertical && speed * span / 3 > 3 * depth
    ? end - 2 * depth / speed : start + span * fraction)) : start + brake;
  if (!(depth >= 0 && start < lowest && lowest < end &&
      (pushing ? end - lowest : lowest - start) * speed <= 3 * depth)) return null;
  const curve = poseCurve([
    { second: start, value: 0, velocity: pushing ? 0 : -speed },
    { second: lowest, value: -depth, velocity: 0 },
    { second: end, value: 0, velocity: pushing ? speed : 0 },
  ]);
  return curve.speed + curve.extent <= Number.MAX_VALUE
    ? { lowest, curve, back }
    : null;
}
