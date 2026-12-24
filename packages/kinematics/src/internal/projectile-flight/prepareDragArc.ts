import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieMotionFlightReader as Flight,
  IAutoMovieBodyDrag,
  IAutoMovieProjectileFlight,
} from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import type { prepareArc } from "./prepareArc";

/** Bind a still-air launch in elapsed seconds to its closed film interval. */
export function prepareDragArc(
  { origin, velocity, gravity, scope }: Parameters<typeof prepareArc>[0],
  drag: IAutoMovieBodyDrag,
  mass: number,
): (Flight & { readonly path: IAutoMovieProjectileFlight }) | null {
  const { start, end } = scope;
  const duration: number = end - start;
  if (duration <= 0 || drag.area <= 0 || drag.coefficient <= 0 || mass <= 0)
    return null;
  try {
    const path: IAutoMovieProjectileFlight = Air.prepareProjectileDragFlight(
      {
        origin,
        velocity,
        gravity,
        drag: { coefficient: drag.coefficient, area: drag.area, mass },
      },
      duration,
    );
    const last = path.at(duration);
    // Detect this operation's own integration overflow.
    if (
      AutoMovieGeometryMath.overflowsBinary64(Math.hypot(last.position.x, last.position.y, last.position.z)) ||
      AutoMovieGeometryMath.overflowsBinary64(Math.hypot(last.velocity.x, last.velocity.y, last.velocity.z))
    )
      return null;
    return {
      path,
      interval: { start, end },
      at: (time) => path.at(Math.min(duration, Math.max(0, time - start))),
    };
  } catch (error) {
    if (error instanceof RangeError) return null;
    throw error;
  }
}
