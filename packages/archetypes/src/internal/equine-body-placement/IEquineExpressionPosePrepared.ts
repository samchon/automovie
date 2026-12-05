import type { IAutoMovieQuaternion } from "@automovie/interface";
import { AutoMovieArchetypeQuadrupedBody } from "../../animals/AutoMovieArchetypeQuadrupedBody";

import type { IEquineExpressionPosePart } from "./IEquineExpressionPosePart";

/**
 * The source's rest frames and carriers, prepared once.
 */
export interface IEquineExpressionPosePrepared {
  /**
   * The trunk bar's rest rotation.
   */
  trunk: IAutoMovieQuaternion;

  /**
   * The head bar's rest rotation.
   */
  head: IAutoMovieQuaternion;

  /**
   * The carrier and role of each part, at the part's place in the source's
   * parts.
   */
  parts: readonly IEquineExpressionPosePart[];

  /**
   * The carrier of each contact, at the contact's place in the source's
   * affordances.
   */
  contacts: readonly AutoMovieArchetypeQuadrupedBody.Bone[];
}
