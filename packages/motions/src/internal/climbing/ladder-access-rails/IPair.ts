import type { IRail as ILadderAccessRailsRail } from "./IRail";

/**
 * Both side rails.
 */
export interface IPair {
  /**
   * The rail at the climber's left.
   */
  left: ILadderAccessRailsRail;

  /**
   * The rail at the climber's right.
   */
  right: ILadderAccessRailsRail;
}
