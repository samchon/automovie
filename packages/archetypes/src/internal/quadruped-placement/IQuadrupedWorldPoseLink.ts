import type { IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * A bone, its parent and its fixed attachment in the parent's frame, metres.
 */
export interface IQuadrupedWorldPoseLink {
  /**
   * The bone.
   */
  bone: AutoMovieArchetypeQuadrupedBody.Bone;

  /**
   * Its parent, null for the trunk.
   */
  parent: AutoMovieArchetypeQuadrupedBody.Bone | null;

  /**
   * Its joint origin in the parent's frame, metres.
   */
  attachment: IAutoMovieVector3;
}
