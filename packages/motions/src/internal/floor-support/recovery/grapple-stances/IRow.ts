import type { IEntry as IGrappleStancesEntry } from "./IEntry";
import type { Finish as GrappleStancesFinish } from "./Finish";
import type { RowGrip } from "./RowGrip";

/**
 * Paired preferences and contact family for a staged scene.
 */
export interface IRow {
  /**
   * Default scene length in seconds.
   */
  seconds: number;
  /**
   * Initiating actor's entry.
   */
  initiator: IGrappleStancesEntry;
  /**
   * Receiving actor's response.
   */
  receiver: IGrappleStancesEntry;
  /**
   * The shared transition to the final supports.
   */
  finish: GrappleStancesFinish;
  /**
   * Initiator's right-lead grip family.
   */
  grip: RowGrip;
}
