import type {
  IAutoMovieMotionHumanSeated,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

/**
 * One affordance a seat names for a side of its sitter.
 */
export interface IHumanSeatNamedSupport {
  /**
   * Its id.
   */
  id: string;

  /**
   * Its frame in the world, where the object is.
   */
  frame: (
    world: IAutoMovieRigidTransform,
  ) => IAutoMovieMotionHumanSeated.IHandhold;
}
