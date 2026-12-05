import type { Cover as HumanArmConnectCover } from "./Cover";

/**
 * An interval of a motion's states still to check, by index, and the
 * nearest states read on either side of it.
 */
export interface IInterval<State> {
  /**
   * Its first state.
   */
  first: number;

  /**
   * Its last state.
   */
  second: number;

  /**
   * The reading of the nearest state read before it, if any.
   */
  before: HumanArmConnectCover<State> | undefined;

  /**
   * That state's index.
   */
  from: number;

  /**
   * The reading of the nearest state read after it.
   */
  after: HumanArmConnectCover<State> | undefined;

  /**
   * That state's index.
   */
  to: number;
}
