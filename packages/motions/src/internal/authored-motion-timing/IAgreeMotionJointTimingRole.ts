import type { IAutoMovieMotionJointTiming } from "@automovie/interface";

/**
 * One role's part in the agreement.
 */
export interface IAgreeMotionJointTimingRole {
  /**
   * The performer's subject id.
   */
  subject: string;

  /**
   * The film second the role sets out, seconds.
   */
  start: number;

  /**
   * Its least length of each phase, seconds, in the act's phase order.
   */
  needs: readonly IAutoMovieMotionJointTiming.INeed[];
}
