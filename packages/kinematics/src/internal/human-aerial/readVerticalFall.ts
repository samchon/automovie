import { AutoMovieGeometryGravity as Gravity } from "@automovie/geometry";
import type { IAutoMovieProjectileState } from "@automovie/interface";

import type { IAerialClock } from "./IAerialClock";

export function readVerticalFall(
  clock: Pick<IAerialClock, "origin" | "launch">,
  drag: NonNullable<IAerialClock["drag"]>,
  time: number,
): IAutoMovieProjectileState {
  const { terminal, coefficient, ascent, rise } = drag;
  const u: number = (time - ascent) * (Gravity.STANDARD / terminal);
  let drop: number;
  let speed: number;
  if (time < ascent) {
    const ratio: number = Math.tan(u);
    drop = Math.log1p(ratio * ratio) / (2 * coefficient);
    speed = terminal * ratio;
  } else {
    const initial: number = Math.max(0, -clock.launch.y) / terminal;
    // Factor out exp(u) so that a long fall never overflows cosh.
    const lost: number = -Math.expm1(-2 * u);
    const tangent: number = Math.tanh(u);
    // At small u, evaluate cosh(u)-1 as 2 sinh²(u/2) to avoid cancellation.
    drop = (u < 1 ? Math.log1p(2 * Math.sinh(u / 2) ** 2 + initial * Math.sinh(u))
      : u + Math.log1p((initial - 1) * (lost / 2))) / coefficient;
    speed = terminal * ((initial + tangent) / (1 + initial * tangent));
  }
  return {
    position: { ...clock.origin, y: clock.origin.y + rise - drop },
    velocity: { ...clock.launch, y: -speed },
  };
}
