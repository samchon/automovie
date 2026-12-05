import type { IJumpPushArmsArm } from "./IJumpPushArmsArm";

/**
 * Both arms' readers.
 */
export interface IJumpPushArmsArms {
  /**
   * The left arm.
   */
  left: IJumpPushArmsArm;

  /**
   * The right arm.
   */
  right: IJumpPushArmsArm;
}
