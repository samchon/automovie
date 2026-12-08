import type {
  IAutoMovieMotionHumanAuditTangleModel,
  IAutoMovieMotionHumanColliders,
  IAutoMovieVector3,
} from "@automovie/interface";

/**
 * A body placed as the audit reads it, beside what else it is read against.
 */
export interface IHumanAuditModelFrame {
  /**
   * The body's tangle model.
   */
  model: IAutoMovieMotionHumanAuditTangleModel.IModel;

  /**
   * The body's segments placed, in the model's part order.
   */
  placed: IAutoMovieMotionHumanColliders.IPlaced[];

  /**
   * Each part's probes in world metres, in the model's part and probe order:
   * its colliders' corners, then the points along its bone; the hand group's
   * digits are parts of their own.
   */
  probes: IAutoMovieVector3[][];

  /**
   * Another body's segments the body is read against, a partner's; none when
   * absent.
   */
  others: readonly IAutoMovieMotionHumanColliders.IPlaced[];

  /**
   * Segments no human body carries the body is read against, a prop's, a
   * carrier's or an animal's; none when absent.
   */
  externals: readonly IAutoMovieMotionHumanColliders.IExternal[];
}
