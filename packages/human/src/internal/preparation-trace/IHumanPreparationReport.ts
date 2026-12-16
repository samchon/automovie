import type { IHumanPreparationInterval } from "./IHumanPreparationInterval";
import type { IHumanPreparationPayload } from "./IHumanPreparationPayload";

/** Adjacent caller intervals partition elapsed time, including waits and observers. */
export interface IHumanPreparationReport {
  readonly outcome: "complete" | "failed" | "cancelled";
  /**
   * Time from the first sample through teardown in milliseconds.
   *
   * @minimum 0
   */
  readonly elapsedMs: number;
  /**
   * Caller thread CPU time in milliseconds.
   *
   * @minimum 0
   */
  readonly callerCpuMs: number;
  /** @minItems 1 */
  readonly intervals: readonly IHumanPreparationInterval[];
  readonly payloads: readonly IHumanPreparationPayload[];

  /**
   * Peak of tracked payloads, including simultaneous inputs and outputs per stage.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly peakPayloadBytes: number;
}
