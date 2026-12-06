import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanVerdicts,
} from "@automovie/interface";

import type { IHumanVerdictAuditAction } from "./IHumanVerdictAuditAction";

/**
 * A performer's prepared declarations and the spans their audits read.
 */
export interface IHumanVerdictPlayed {
  subject: string;
  segments: readonly IAutoMovieMotionHumanVerdicts.ISegment[];
  spans: readonly IHumanVerdictAuditAction[];
  audit: readonly IAutoMovieMotionHumanAuditMotion.ISpan[];
  water: (t: number) => boolean;
}
