import type { IAutoMovieVector3 } from "@automovie/interface";

import type { IPrepareJumpPosturePhase } from "./IPrepareJumpPosturePhase";

/**
 * The phase with the flight's ballistic start and the landing's end, as the
 * jump hands them over.
 */
export interface IPrepareJumpPostureFlight extends IPrepareJumpPosturePhase {
  /**
   * The centre of mass at take-off, world metres.
   */
  centre: IAutoMovieVector3;

  /**
   * The centre's take-off velocity, metres a second.
   */
  launch: IAutoMovieVector3;

  /**
   * Where the landing's absorption ends, action-local seconds.
   */
  settled: number;
}
