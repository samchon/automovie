import type { IAutoMovieMotionHumanEnsemble } from "@automovie/interface";

import type { IHalfMember as IHumanCrowdHalfMember } from "../../gait-admission/human-crowd/IHalfMember";

/**
 * What the queue reads of a member: its name, mark, detail and breadth.
 */
export interface IMember
  extends
    Pick<
      IAutoMovieMotionHumanEnsemble.IMember,
      "subject" | "place" | "detail"
    >,
    IHumanCrowdHalfMember {}
