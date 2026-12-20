import type {
  IAutoMovieBodyDrag,
  IAutoMovieMotionFlightReader as Flight,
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
  if (![duration, drag.area, drag.coefficient, mass].every((value) => value > 0 && Number.isFinite(value))) return null;
  try {
    const path: IAutoMovieProjectileFlight = Air.prepareProjectileDragFlight({
      origin, velocity, gravity, drag: { coefficient: drag.coefficient, area: drag.area, mass },
    }, duration);
    const last = path.at(duration);
    if (!Number.isFinite(Math.hypot(last.position.x, last.position.y, last.position.z)) ||
        !Number.isFinite(Math.hypot(last.velocity.x, last.velocity.y, last.velocity.z))) return null;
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
