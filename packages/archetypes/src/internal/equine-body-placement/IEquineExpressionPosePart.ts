import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

/**
 * One part's carrier and the role it plays in the channels.
 */
export interface IEquineExpressionPosePart {
  /**
   * The bone that carries the part: the part's own for a rig bone.
   */
  carrier: AutoMovieArchetypeQuadrupedBody.Bone;

  /**
   * The channel that turns the part about its own root, when it has one.
   */
  role?: "leftEar" | "rightEar" | "jaw" | "lip";
}
