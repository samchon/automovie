import type {
  IAutoMovieMotionHumanAuditMotion,
  IAutoMovieMotionHumanAuditTiming,
} from "@automovie/interface";

export interface IHumanVerdictAuditAction extends Omit<
  IAutoMovieMotionHumanAuditMotion.ISpan,
  "plan"
> {
  plan: IAutoMovieMotionHumanAuditMotion.ISpanPlan &
    IAutoMovieMotionHumanAuditTiming.ISpanPlan;
}
