import type { IAutoMovieVector3 } from "@automovie/interface";

import type { Hand as OperateLongInsertTrajectoryHand } from "./Hand";
import type { IRange as IOperateLongInsertTrajectoryRange } from "./IRange";

/**
 * The bore, the body and the staff.
 */
export interface IProps {
  /**
   * The bore's mouth, world metres.
   */
  mouth: IAutoMovieVector3;

  /**
   * The bore's outward normal, world.
   */
  normal: IAutoMovieVector3;

  /**
   * Each hand's shoulder at the entry stance, world metres.
   */
  shoulders: Readonly<Record<OperateLongInsertTrajectoryHand, IAutoMovieVector3>>;

  /**
   * The unit horizontal line a step moves the body along, toward the mouth.
   */
  step: IAutoMovieVector3;

  /**
   * How far from its shoulder a hand holds, metres.
   */
  reach: number;

  /**
   * How far behind the working point the carrying hand held the staff at
   * entry, metres.
   */
  grip: number;

  /**
   * The staff's grippable run, metres behind the working point.
   */
  shaft: IOperateLongInsertTrajectoryRange;

  /**
   * How near the mouth a hand comes, metres.
   */
  clear: number;

  /**
   * How far apart the two hands hold along the staff, metres.
   */
  gap: number;

  /**
   * How deep the working point goes, metres.
   */
  depth: number;

  /**
   * Whether the staff is drawn back out.
   */
  withdraw: boolean;
}
