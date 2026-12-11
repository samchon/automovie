import type { IAutoMovieMotionError, IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanRefusal } from "@automovie/interface";

/** A finding and any displayed evidence from the attempt that measured it. */
export interface INotice {
  finding: IAutoMovieMotionHumanRefusal.IProps;
  witness?: IAutoMovieMotionHumanActionContext.INoticeWitness;
  severity?: IAutoMovieMotionError["severity"];
}
