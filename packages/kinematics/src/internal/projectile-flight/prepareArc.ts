import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightLaunch as Launch,
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieProjectileState,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

// Drake a09e1934, multibody/benchmarks/free_body/free_body.cc:115-128 and
// test/multibody_plant_free_body_test.cc:92-117. Time is elapsed film seconds.
export function prepareArc({ origin, velocity, gravity, scope }: Omit<Launch, "radius">): Flight | null {
  const { start, end } = scope;
  const duration: number = end - start;
  if (duration < 0 || Math3.overflowsBinary64(duration)) return null;
  const half: number = duration / 2;
  // Bound both terms independently so that no intermediate read can overflow.
  for (const axis of ["x", "y", "z"] as const) {
    const speed: number = Math.abs(velocity[axis]);
    const change: number = duration * Math.abs(gravity[axis]);
    if (Math3.overflowsBinary64(speed + change) ||
        Math3.overflowsBinary64(Math.abs(origin[axis]) + duration * speed + half * change)) return null;
  }
  return {
    interval: { start, end },
    at(time: number): IAutoMovieProjectileState {
      const t: number = Math.min(end, Math.max(start, time)) - start;
      const dv: Vector = V.scale(gravity, t);
      return {
        // Use the mean velocity before translating. A return to the
        // release height then cancels exactly even with a nonzero origin.
        position: V.addScaled(origin, V.addScaled(velocity, dv, 0.5), t),
        velocity: V.add(velocity, dv),
      };
    },
  };
}
