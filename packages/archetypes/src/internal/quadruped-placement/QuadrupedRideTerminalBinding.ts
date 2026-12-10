import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IQuadrupedRideTerminalEnd } from "./IQuadrupedRideTerminalEnd";

/**
 * A limb's binding: its support for a terminal orientation, a lateral solve
 * and a support plane, or for a terminal trailing its third bar
 * (`IQuadrupedRidePoseGoalsGoal.trailing`), which takes neither.
 */
export type QuadrupedRideTerminalBinding = (
  orientation: IAutoMovieQuaternion | undefined,
  lateral: boolean,
  normal?: IAutoMovieVector3,
  trailing?: true,
) => IQuadrupedRideTerminalEnd;
