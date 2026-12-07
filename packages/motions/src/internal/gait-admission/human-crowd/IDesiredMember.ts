import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import type { IDesiredMemberBody as IHumanCrowdDesiredMemberBody } from "./IDesiredMemberBody";

/**
 * What a member's desire reads of it.
 */
export interface IDesiredMember extends Pick<
  IAutoMovieMotionHumanEnsemble.IMember,
  "index" | "proficiency" | "attributes"
> {
  /**
   * The member's hip height.
   */
  body: IHumanCrowdDesiredMemberBody;
}
