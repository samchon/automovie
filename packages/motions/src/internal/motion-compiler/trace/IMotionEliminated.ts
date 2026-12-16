import type { IMotionAddress } from "../IMotionAddress";
import type { MotionStage } from "../MotionStage";
import type { IMotionDeclaration } from "./IMotionDeclaration";

/** An unentered branch has a source but no invented runtime iteration. */
export interface IMotionEliminated {
  readonly type: "eliminated";
  readonly source: IMotionDeclaration;
  readonly stage: MotionStage;
  /** @minimum 0 */
  readonly slot: number;
  readonly execution?: IMotionAddress;
  /** Placed interval retained when a settlement request avoids reauthoring. */
  readonly interval?: readonly [number, number];
  readonly generation?: number;
  /**
   * Guard slot when one decided the omission.
   *
   * @minimum 0
   */
  readonly witness?: number;
  readonly reason: "undemanded" | "guard";
}
