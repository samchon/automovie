import type {
  IAutoMovieMotionMeetingRole,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IHumanMeetingKindPivot } from "./IHumanMeetingKindPivot";

/**
 * What the kind declares of one role, as readers of the role where it stands.
 */
export interface IHumanMeetingKindDeclared {
  /**
   * The role's name.
   */
  name: string;

  /**
   * Whether its contact is a site of its body.
   */
  site: boolean;

  /**
   * Its contact's pivot.
   */
  pivot: (role: IAutoMovieMotionMeetingRole) => IHumanMeetingKindPivot;

  /**
   * Its hand's band height, world metres; none for a site.
   */
  band: (role: IAutoMovieMotionMeetingRole) => number | null;

  /**
   * Where its contact starts: its hand at rest, or its site.
   */
  rest: (role: IAutoMovieMotionMeetingRole) => IAutoMovieVector3;

  /**
   * Its contact's outward normal, at the floor direction to its partner.
   */
  facing: (forward: IAutoMovieVector3) => IAutoMovieVector3;
}
