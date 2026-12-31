/** Rejection finding emitted when a paired reference record fails protocol admission. */
export interface IPairedBodyRejection {
  readonly code:
    | "missingReference"
    | "missingProvenance"
    | "missingSurface"
    | "missingLandmarks"
    | "unmappedControl"
    | "nonRigidFrame"
    | "missingContours"
    | "inactivePin"
    | "clampedTarget"
    | "mismatchedShoulderDefinition"
    | "duplicateTape"
    | "unitConversionMismatch"
    | "handednessMismatch"
    | "postureMismatch"
    | "presetMixedWithTargetDriven"
    | "conversionError";
  readonly field: string;
  readonly detail: string;
}
