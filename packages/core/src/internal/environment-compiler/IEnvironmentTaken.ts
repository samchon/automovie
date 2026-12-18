import type { IAutoMoviePlanarPoint } from "@automovie/interface";

/** A convex area of a room's floor that something other than furniture holds. */
export interface IEnvironmentTaken {
  /** Names what holds it in a finding. */
  readonly name: string;

  /** Its corners in the room's frame, in order; `y` is the frame's `Z`. */
  readonly area: readonly IAutoMoviePlanarPoint[];
}
