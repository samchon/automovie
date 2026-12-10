import type { IAutoMovieMotionHumanActionContext, IAutoMovieMotionHumanRefusal } from "@automovie/interface";

/** A warning and any displayed evidence from the attempt that measured it. */
export interface INotice {
  finding: IAutoMovieMotionHumanRefusal.IProps;
  witness?: IAutoMovieMotionHumanActionContext.INoticeWitness;
}
