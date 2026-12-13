import type { IAutoMovieMotionMeetingRole } from "@automovie/interface";

import type { IHumanMeetingKindPivot } from "./IHumanMeetingKindPivot";
import type { IHumanMeetingKindDeclared } from "./IHumanMeetingKindDeclared";

/**
 * A role and what the kind declares of it.
 */
export interface IHumanMeetingKindMet {
  /**
   * The role.
   */
  role: IAutoMovieMotionMeetingRole;

  /** Shared by placement and by both surface normals. */
  pivot: IHumanMeetingKindPivot;

  /**
   * What the kind declares of it.
   */
  declared: IHumanMeetingKindDeclared;
}
