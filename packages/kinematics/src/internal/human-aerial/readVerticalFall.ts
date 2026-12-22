import type { IAutoMovieProjectileState } from "@automovie/interface";
import { AutoMoviePhysicsPhysicalAirOperations as Air } from "@automovie/physics";

import type { IAerialClock } from "./IAerialClock";

/** Delegate 1-D quadratic-drag state evaluation to `@automovie/physics`. */
export function readVerticalFall(
  clock: Pick<IAerialClock, "origin" | "launch">,
  drag: NonNullable<IAerialClock["drag"]>,
  time: number,
): IAutoMovieProjectileState {
  return Air.readVerticalDragFall(clock.origin, clock.launch, drag, time);
}
