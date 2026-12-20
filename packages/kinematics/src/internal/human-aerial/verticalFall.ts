import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import type { IAerialClock } from "./IAerialClock";

// MuJoCo da8449a12f src/engine/engine_passive.c:1551-1563 and
// test/engine/engine_passive_test.cc:236-300. In still air the blunt
// coefficient times projected area is Cd A / 2. For downward speed w,
// w' = g - k w |w|. Switch from tan to tanh at the top of an upward exit.
export function verticalFall(height: number, upward: number, area: number, mass: number) {
  const coefficient: number = (Air.AIR_DENSITY / 2) * area / mass;
  const terminal: number = Math.sqrt(Gravity.STANDARD) / Math.sqrt(coefficient);
  const rate: number = Gravity.STANDARD / terminal;
  const ratio: number = Math.max(0, upward) / terminal;
  const ascent: number = Math.atan(ratio) / rate;
  const rise: number = (ratio <= 1 ? Math.log1p(ratio * ratio) / 2 : Math.log(Math.hypot(1, ratio))) / coefficient;
  const initial: number = Math.max(0, -upward) / terminal;
  // exp(k drop) = cosh(rate t) + initial sinh(rate t). Solve for
  // exp(rate t) after scaling by exp(-k drop), including superterminal exits.
  const distance: number = coefficient * (height + rise);
  const decay: number = Math.exp(-distance);
  const square: number = -Math.expm1(-2 * distance);
  const scaled: number = initial * decay;
  const final: number = Math.hypot(Math.sqrt(square), scaled);
  // Rationalize final - scaled before forming exp(rate t) - 1.
  // Both terms are positive even for a very short superterminal drop.
  const numerator: number = -Math.expm1(-distance) + square / (final + scaled);
  const excess: number = numerator / (decay + scaled);
  const elapsed: number = excess <= Number.MAX_VALUE ? Math.log1p(excess)
    : distance + Math.log(numerator) - Math.log1p(initial);
  const seconds: number = ascent + elapsed / rate;
  const speed: number = terminal * final;
  if (!(coefficient > 0 && terminal > 0 && distance > 0 && seconds > ascent && speed > 0 &&
      (upward <= 0 || (rise > 0 && ascent > 0)) && final + scaled <= Number.MAX_VALUE &&
      coefficient + terminal + rise + speed + seconds + initial + rate <= Number.MAX_VALUE)) return null;
  const drag: NonNullable<IAerialClock["drag"]> = { terminal, coefficient, rise, ascent };
  return { seconds, drag };
}
