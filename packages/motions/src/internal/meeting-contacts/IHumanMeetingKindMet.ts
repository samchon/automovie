import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import type { IHumanMeetingKindDeclared } from "./IHumanMeetingKindDeclared";

/**
 * A role and what the kind declares of it.
 */
export interface IHumanMeetingKindMet {
  /**
   * The role.
   */
  role: IAutoMovieMotionMeetingRole;

  /**
   * What the kind declares of it.
   */
  declared: IHumanMeetingKindDeclared;
}
