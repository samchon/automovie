import { angleBetween } from "./angleBetween";
import { prepareSettling } from "./prepareSettling";
import { prepareWound } from "./prepareWound";

/**
 * A reader of the change of γ/2 over a distance, by the case of `p = κ d`.
 */
export function prepareSwept(
  p: number,
  curvature: number,
  drawbar: number,
  start: number,
): (s: number) => number {
  if (Math.abs(p) < 1) return prepareSettling(p, drawbar, start);
  const half: number = start / 2;
  const sine: number = Math.sin(half);
  const cosine: number = Math.cos(half);
  if (Math.abs(p) === 1) {
    // u = tan(γ/2) = S/C with root r = sign p; 1/(u − r) = 1/(u₀ − r) − κs/2.
    // In homogeneous form the point (C − K κ s/2, r(C − K κ s/2) + K),
    // K = S − r C, moves on a straight line that misses the origin, so the
    // swept angle of γ/2 is the angle between its ends.
    const r: number = Math.sign(p);
    const k: number = sine - r * cosine;
    const rate: number = k * curvature;
    return (s: number): number => {
      const x: number = cosine - (rate * s) / 2;
      return angleBetween(cosine, sine, x, r * x + k);
    };
  }
  // u = P + Q tan φ, P = 1/p, Q = sqrt(1 − P²), φ = φ₀ + Q κ s / 2.
  const big: number = 1 / p;
  const q: number = Math.sqrt((1 - big) * (1 + big));
  const phase: number = Math.atan2(sine - big * cosine, q * cosine);
  const wound: (phase: number) => number = prepareWound(big, q);
  const before: number = wound(phase);
  const rate: number = q * curvature;
  return (s: number): number => wound(phase + (rate * s) / 2) - before;
}
