import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";

import type { IAmplitude } from "../pendulum/IAmplitude";
import { prepareAmplitude } from "../pendulum/prepareAmplitude";
import { reachAmplitude } from "../pendulum/reachAmplitude";
import type { IPreparedTopple } from "./IPreparedTopple";

/**
 * Prepare the fall of a body that turns about its feet as one stiff pendulum.
 *
 * `p'' = w^2 sin p` keeps `a^2 = (p' / 2)^2 - w^2 sin^2(p / 2)`. With
 * `K^2 = a^2 + w^2` the tangent of half the turn is `(a / K) sc(K t)`, whose
 * complementary modulus is `a / K`.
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
  const amplitude: IAmplitude = prepareAmplitude(share);
  /** The second at which the pendulum that passed the top at zero has a turn. */
  function when(turn: number): number {
    return reachAmplitude(amplitude, Math.atan2(Math.tan(turn / 2), share)) / pace;
  }
  const passed: number = when(angle);
  return { height, seconds: when(Math.PI / 2) - passed, angle, pace, share, amplitude, passed };
}
