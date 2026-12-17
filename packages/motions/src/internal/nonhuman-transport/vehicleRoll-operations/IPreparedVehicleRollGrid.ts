import type { IAutoMovieMotionTrajectory } from "@automovie/interface";

import type { IPiece } from "./IPiece";
import type { IVehicleRollSample } from "./IVehicleRollSample";

export interface IPreparedVehicleRollGrid {
  /** Pure rolling on authored straight legs has no distance correction. */
  readonly straight: boolean;
  readonly trajectory: IAutoMovieMotionTrajectory.IPlan;
  readonly start: number;
  readonly end: number;
  readonly pieces: readonly IPiece[];
  /** Reuse the trajectory state when the pose already read it. */
  sample(
    t: number,
    state?: IAutoMovieMotionTrajectory.IState,
  ): IVehicleRollSample;
}
