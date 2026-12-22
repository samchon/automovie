import type { IAutoMovieRigidTransform } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** The parts of one pass of a loop, whose end is its start. */
export interface IClosedLoop {
  readonly parts: readonly IHumanAction.Part[];

  /**
   * The root's place at the first key, in the frame the pass is entered in.
   * Absent where the pass starts at that frame. A further pass takes it out of
   * the place it is entered at, or it would add up from pass to pass.
   */
  readonly opening?: IAutoMovieRigidTransform;
}
