import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieProjectileState } from "@automovie/interface";

import type { IAerialClock } from "./IAerialClock";

export function readVerticalFall(
  clock: Pick<IAerialClock, "origin" | "launch">,
  drag: NonNullable<IAerialClock["drag"]>,
  time: number,
): IAutoMovieProjectileState {
  const { terminal, coefficient, ascent, rise } = drag;
  const rate: number = Gravity.STANDARD / terminal;
  let height: number;
  let speed: number;
  if (time < ascent) {
    const phase: number = time * rate;
    const initial: number = clock.launch.y / terminal;
    const sine: number = Math.sin(phase);
    // Integrate forward from launch instead of subtracting two apex heights.
    height = Math.log1p(initial * sine - 2 * Math.sin(phase / 2) ** 2) / coefficient;
    speed = time <= ascent / 2
      ? -terminal * ((initial * Math.cos(phase) - sine) / (Math.cos(phase) + initial * sine))
      : -terminal * Math.tan((ascent - time) * rate);
  } else {
    const u: number = (time - ascent) * rate;
    const initial: number = Math.max(0, -clock.launch.y) / terminal;
    // Factor out exp(u) so that a long fall never overflows cosh.
    const lost: number = -Math.expm1(-2 * u);
    const tangent: number = Math.tanh(u);
    // At small u, evaluate cosh(u)-1 as 2 sinh²(u/2) to avoid cancellation.
    height = rise - (u < 1 ? Math.log1p(2 * Math.sinh(u / 2) ** 2 + initial * Math.sinh(u))
      : u + Math.log1p((initial - 1) * (lost / 2))) / coefficient;
    speed = terminal * ((initial + tangent) / (1 + initial * tangent));
  }
  return {
    position: { ...clock.origin, y: clock.origin.y + height },
    velocity: { ...clock.launch, y: -speed },
  };
}
