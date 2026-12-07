import type { IAutoMovieModelPart } from "@automovie/interface";

import type { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * A private part and its already admitted explicit carrier.
 */
export interface IPrepareQuadrupedPoseBinding {
  /**
   * Private geometry/frame snapshot; never returned or mutated by support
   * queries.
   */
  part: IAutoMovieModelPart;

  /**
   * Bone whose rigid delta carries this part.
   */
  bone: AutoMovieArchetypeQuadrupedBody.Bone;
}
