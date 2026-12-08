import type {
  IAutoMovieMotionHumanBalance,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionTarget,
} from "@automovie/interface";

/** The set boundary and end on the command's clock, and the prepared options. */
export interface IBrace {
  set: number;
  end: number;
  kind: IAutoMovieMotionHumanBase.IBrace["kind"];
  toward: IAutoMovieMotionTarget | undefined;
  balanceWindow?: IAutoMovieMotionHumanBalance.Window;
}
