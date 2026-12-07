import type { IAutoMovieMotionHumanAudit } from "@automovie/interface";

/** Physical bounds in report order. */
export const HUMAN_MOTION_AUDIT_CHECKS: readonly IAutoMovieMotionHumanAudit.Check[] = [
  "tangle",
  "floor",
  "slip",
  "lift",
  "jump",
  "reversal",
  "speed",
  "balance",
];
