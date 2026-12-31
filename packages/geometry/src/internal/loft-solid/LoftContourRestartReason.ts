/** Reason a multi-part contour restarted without certified clear-run splicing. */
export type LoftContourRestartReason =
  | "splice-failed"
  | "missing-mirror-twin"
  | "nonmanifold-splice"
  | "turned-faces-after-splice";
