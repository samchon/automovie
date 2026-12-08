import type {
  AutoMovieHumanSide,
  IAutoMovieMotionHumanOperateInsert,
  IAutoMovieMotionHumanStrikingHeld,
} from "@automovie/interface";

import type { IConstants as IOperateInsertRouteConstants } from "../operate-insert-route/IConstants";

/**
 * What `operate` passes.
 */
export interface IProps extends IOperateInsertRouteConstants {
  /**
   * The insertion, its depth resolved.
   */
  mechanism: IAutoMovieMotionHumanOperateInsert.IMechanism;

  /**
   * The hand that holds the staff.
   */
  side: AutoMovieHumanSide;

  /**
   * The staff as that hand holds it.
   */
  tool: IAutoMovieMotionHumanStrikingHeld.ITool;

  /**
   * The socket's mouth and outward normal, world.
   */
  socket: IAutoMovieMotionHumanOperateInsert.ITargetSocket;
}
