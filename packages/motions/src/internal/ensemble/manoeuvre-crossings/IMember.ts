import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import type { IHalfMember as IHumanCrowdHalfMember } from "../../gait-admission/human-crowd/IHalfMember";

/**
 * What the check reads of a member: its name and its shoulders' breadth.
 */
export interface IMember
  extends
    Pick<IAutoMovieMotionHumanEnsemble.IMember, "subject">,
    IHumanCrowdHalfMember {}
