import type {
  IAutoMovieMotionHumanDefault,
  IAutoMovieMotionHumanEffector,
  IAutoMovieMotionHumanEffectorGoal,
  IAutoMovieMotionHumanRepeat,
} from "@automovie/interface";
import type { HumanReachTrajectoryRead } from "./HumanReachTrajectoryRead";

/*
 * What an arm stroke needs: the stroke, its point, the window, the events
 * prefix and envelope, the read the trajectory holds before it, and the read
 * of a still effector goal (the trajectory's per-goal reader).
 */
export interface IHumanStrokeArm {
  stroke: IAutoMovieMotionHumanRepeat.IStroke;
  effector?: IAutoMovieMotionHumanEffector;
  count: number;
  start: number;
  end: number;
  events?: string;
  envelope?: "flat" | "sine2";
  base?: HumanReachTrajectoryRead;
  reader: (
    goal: IAutoMovieMotionHumanEffectorGoal,
  ) => HumanReachTrajectoryRead;
  /* Where the defaults the stroke reads are reported (a trace's limits). */
  uses?: IAutoMovieMotionHumanDefault.IUse[];
}
