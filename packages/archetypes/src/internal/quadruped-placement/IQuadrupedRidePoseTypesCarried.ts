import type { IAutoMovieTransform } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/domestic/AutoMovieArchetypeQuadrupedBody";

/**
 * A contact a body bone carries, with its neutral frame.
 */
export interface IQuadrupedRidePoseTypesCarried {
  /**
   * The contact's id.
   */
  id: string;

  /**
   * The carrying bone.
   */
  bone: AutoMovieArchetypeQuadrupedBody.Bone;

  /**
   * The contact's frame in the neutral model, metres.
   */
  frame: IAutoMovieTransform;
}
