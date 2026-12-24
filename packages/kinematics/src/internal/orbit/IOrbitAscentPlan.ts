import type {
  IAutoMovieMotionTrajectory,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IOrbitAscentFlight } from "./IOrbitAscentFlight";
import type { IOrbitAscentPhase } from "./IOrbitAscentPhase";
import type { IOrbitAscentPitch } from "./IOrbitAscentPitch";

/** An admitted ascent as plain data. `readOrbitAscent` reads it. */
export interface IOrbitAscentPlan {
  readonly start: number;
  readonly end: number;
  readonly instants: readonly IAutoMovieMotionTrajectory.IPlanInstant[];
  readonly pad: IAutoMovieVector3;

  /** Degrees about the vertical, within one turn. */
  readonly heading: number;
  readonly pitch: IOrbitAscentPitch;
  readonly phases: readonly IOrbitAscentPhase[];

  /** The flight at the last cutoff. */
  readonly cutoff: IOrbitAscentFlight;
}
