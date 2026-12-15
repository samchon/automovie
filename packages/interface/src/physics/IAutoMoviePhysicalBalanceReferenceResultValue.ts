import type { IAutoMovieRigidTransform } from "../geometry/primitive/IAutoMovieRigidTransform";

/** The `IResult`. */
export interface IAutoMoviePhysicalBalanceReferenceResultValue {
  /** Fitted placements already delivered at the boundary. */
  completed: Record<
    string,
    IAutoMovieRigidTransform
  >;
  /** Authored placements at the same boundary. */
  before: Record<
    string,
    IAutoMovieRigidTransform
  >;
}
