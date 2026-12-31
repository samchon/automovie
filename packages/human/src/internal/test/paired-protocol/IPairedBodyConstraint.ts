/** One body-control constraint record captured from an independent reference solver. */
export interface IPairedBodyConstraint {
  /** Control name (for example a key of `HUMAN_BODY_ANATOMY_TAPE_FIELD` or a caliper name). */
  readonly name: string;
  /** Explicit anatomical site definition (for example `biacromial`, `bideltoid`, `naturalWaist`). */
  readonly siteDefinition: string;
  readonly side: "left" | "right" | "midline";
  /** Whether the constraint pin was active during the reference solve. */
  readonly active: boolean;
  /** Requested target value in `unit`. */
  readonly target: number;
  /** Target value read back from the reference solver after setting (catches silent clamping). */
  readonly readbackTarget: number;
  /** Achieved measurement evaluated on the solved reference surface in `unit`. */
  readonly achieved: number;
  readonly min: number;
  readonly max: number;
  readonly unit: "cm" | "mm";
}
