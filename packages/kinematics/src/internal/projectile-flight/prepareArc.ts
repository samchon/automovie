import { AutoMovieGeometryMath as Math3 } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieMotionFlightLaunch as Launch,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

/** Bind a drag-free launch to its closed film interval. */
export function prepareArc(
  { origin, velocity, gravity, scope }: Omit<Launch, "radius">,
): Flight | null {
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
  const read = Air.prepareProjectile({ origin, velocity, gravity });
  return {
    interval: { start, end },
    at: (time) => read(Math.min(end, Math.max(start, time)) - start),
  };
}
