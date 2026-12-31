import type { IHumanParameterRig } from "./IHumanParameterRig";

/** Result of hydrating or rebuilding a durable digest-keyed Human parameter rig. */
export interface IPrepareHumanParameterRigResult {
  /** Whether the calibrated rig was restored from storage or freshly rebuilt. */
  readonly type: "restored" | "rebuilt";

  /** Why calibration ran, when this request rebuilt the stored rig. */
  readonly reason?: "missing" | "invalid" | "replacement";

  /** Content address in compiler storage. */
  readonly address: string;

  /** Canonical digest of the placement that was calibrated. */
  readonly inputDigest: string;

  /**
   * Encoded payload byte length in storage.
   *
   * @minimum 0
   * @multipleOf 1
   */
  readonly size: number;

  /** Calibrated skeleton, bind, measures and observations. */
  readonly rig: IHumanParameterRig;
}
