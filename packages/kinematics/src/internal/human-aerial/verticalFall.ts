import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import type { IAerialClock } from "./IAerialClock";

// MuJoCo da8449a12f src/engine/engine_passive.c:1551-1563 and
// test/engine/engine_passive_test.cc:236-300. In still air the blunt
// coefficient times projected area is Cd A / 2. For downward speed w,
// w' = g - k w |w|. Switch from tan to tanh at the top of an upward exit.
export function verticalFall(height: number, upward: number, area: number, mass: number) {
  const coefficient: number = (Air.AIR_DENSITY / 2) * area / mass;
  const terminal: number = Math.sqrt(Gravity.STANDARD / coefficient);
  const rate: number = Gravity.STANDARD / terminal;
  const ratio: number = Math.max(0, upward) / terminal;
  const ascent: number = Math.atan(ratio) / rate;
  const rise: number = Math.log1p(ratio * ratio) / (2 * coefficient);
  const initial: number = Math.max(0, -upward) / terminal;
  // exp(k drop) = cosh(rate t) + initial sinh(rate t). Solve for
  // exp(rate t) after scaling by exp(-k drop), including superterminal exits.
  const distance: number = coefficient * (height + rise);
  const decay: number = Math.exp(-distance);
  const square: number = -Math.expm1(-2 * distance);
  const final: number = Math.hypot(Math.sqrt(square), initial * decay);
  const correction: number = initial <= 1
    ? Math.log1p((1 - initial) * square / (final + initial))
    : Math.log1p(final) - Math.log1p(initial);
  const seconds: number = ascent + (distance + correction) / rate;
  const speed: number = terminal * final;
  if (!(coefficient > 0 && terminal > 0 && seconds > ascent && speed > 0 &&
      coefficient + terminal + rise + speed + seconds + initial + rate <= Number.MAX_VALUE)) return null;
  const drag: NonNullable<IAerialClock["drag"]> = { terminal, coefficient, rise, ascent };
  return { seconds, drag };
}
