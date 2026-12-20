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
) {
  const span: number = end - start;
  const limit: number = angle ?? (pushing ? 70 : 130);
  if (!(limit >= 0 && limit <= 130 && span > 0 && span <= Number.MAX_VALUE && speed >= 0)) return null;
  const natural: number = speed * span * (4 / 27);
  const fraction: number = low === undefined ? 2 / 3 : (low - start) / span;
  const share: number = pushing ? (running ? fraction : fraction ** 2) : 0;
  const cap: number = Math.min(...feet.map((foot) => foot.compression(limit, share)));
  const depth: number = pushing ? cap : Math.min(cap, natural);
  // The middle derivative control has sign 3 depth / duration - speed.
  // If the cap binds on arrival shorten braking before rising to rest.
  const brake: number = speed > 0 ? Math.min(span / 3, 2 * depth / speed) : span / 3;
  const lowest: number = pushing ? low ?? start + span * fraction : start + brake;
  if (!(depth >= 0 && start < lowest && lowest < end &&
      (pushing ? end - lowest : lowest - start) * speed <= 3 * depth)) return null;
  const curve = poseCurve([
    { second: start, value: 0, velocity: pushing ? 0 : -speed },
    { second: lowest, value: -depth, velocity: 0 },
    { second: end, value: 0, velocity: pushing ? speed : 0 },
  ]);
  return curve.speed + curve.extent <= Number.MAX_VALUE ? { lowest, curve } : null;
}
