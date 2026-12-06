import type { IRail } from "./IRail";

/**
 * Both side rails.
 */
export interface IPair {
  /**
   * The rail at the climber's left.
   */
  left: IRail;

  /**
   * The rail at the climber's right.
   */
  right: IRail;
}
