import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMath as Math3,
} from "@automovie/geometry";

import type { IPreparedTopple } from "./IPreparedTopple";

/**
 * Prepare the fall of a body that turns about its feet as one stiff pendulum.
 *
 * `p'' = w^2 sin p` keeps `a^2 = (p' / 2)^2 - w^2 sin^2(p / 2)`. With
 * `K^2 = a^2 + w^2` the tangent of half the turn is `(a / K) sc(K t)`, whose
 * complementary modulus is `a / K` (Abramowitz and Stegun 1964, 16.1 and 16.9).
 *
 * @param props.angle The turn at the start, radians.
 * @param props.rate Its speed there, radians per second. It carries the body
 *   over the top, so `a` is positive.
 */
export function prepareTopple({ height, angle, rate }: { height: number; angle: number; rate: number }): IPreparedTopple {
  const frequency: number = Math.sqrt(Gravity.STANDARD / height);
  const energy: number = Math.sqrt((rate / 2) ** 2 - (frequency * Math.sin(angle / 2)) ** 2);
  const pace: number = Math.hypot(energy, frequency);
  const share: number = energy / pace;
  const amplitude: (u: number) => number = prepareAmplitude(share);
  /** The second at which the pendulum that passed the top at zero has a turn. */
  function when(turn: number): number {
    if (turn === 0) return 0;
    const goal: number = Math.atan2(Math.tan(turn / 2), share);
    let high: number = 1 / pace;
    while (amplitude(pace * high) < goal) high *= 2;
    return Math3.bracketedCrossing({
      f: (second: number): number => amplitude(pace * second) - goal, past: (value: number): boolean => value >= 0,
      low: 0, high, tolerance: 1e-12,
    }).high;
  }
  const passed: number = when(angle);
  const seconds: number = when(Math.PI / 2) - passed;
  return {
    height, seconds,
    angle: (second: number): number => second >= seconds ? Math.PI / 2 : second <= 0 ? angle
      : 2 * Math.atan(share * Math.tan(amplitude(pace * (second + passed)))),
  };
}

/**
 * Jacobi's amplitude for one complementary modulus by the arithmetic-geometric
 * mean (Abramowitz and Stegun 1964, 16.4).
 */
function prepareAmplitude(complement: number): (u: number) => number {
  const ratios: number[] = [];
  let a: number = 1, b: number = complement, c: number = Math.sqrt((1 - complement) * (1 + complement));
  while (c > Number.EPSILON * a) {
    [a, b, c] = [(a + b) / 2, Math.sqrt(a * b), (a - b) / 2];
    ratios.push(c / a);
  }
  const scale: number = a * Math3.pow(2, ratios.length);
  return (u: number): number => ratios.reduceRight(
    (phase: number, ratio: number): number => (phase + Math.asin(ratio * Math.sin(phase))) / 2, scale * u);
}
