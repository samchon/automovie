import type { IStuntFallFoot } from "./IStuntFallFoot";

/**
 * Where both feet stand.
 */
export interface IStuntFallFeet {
  /**
   * The left foot.
   */
  left: IStuntFallFoot;

  /**
   * The right foot.
   */
  right: IStuntFallFoot;
}
