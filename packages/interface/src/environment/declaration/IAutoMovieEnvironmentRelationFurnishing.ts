import type { IAutoMovieFurnishingRelation } from "../IAutoMovieFurnishingRelation";

/**
 * Place a piece in an ordered furnishing run.
 *
 * Check the active relation before lowering it. Reject a wall offset with
 * a predecessor, a gap without one, and references to later pieces or a
 * predecessor on another wall. An absolute override replaces this relation.
 */
export interface IAutoMovieEnvironmentRelationFurnishing {
  readonly type: "furnishing";
  readonly place: IAutoMovieFurnishingRelation;
}
