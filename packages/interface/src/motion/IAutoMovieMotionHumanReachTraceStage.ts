import type { IAutoMovieMotionContactFreedom } from "./IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "./IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "./IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanEffectorGoal } from "./IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanPhases } from "./IAutoMovieMotionHumanPhases";
import type { IAutoMovieMotionHumanTrace } from "./IAutoMovieMotionHumanTrace";

/** A path traced between two instants, joined to the stages around it. */
export interface IAutoMovieMotionHumanReachTraceStage<
  Instant extends string = IAutoMovieMotionHumanPhases.Instant,
> {
  /** The variant's tag: `trace`. */
  type: "trace";
  /** The path. */
  path: IAutoMovieMotionHumanTrace.IPath;
  /**
   * The point that traces; the preceding goal stage's effector when absent (a
   * fingertip, a held baton's tip).
   */
  effector?: IAutoMovieMotionHumanEffector;
  /** The frame in which the path is laid out. */
  frame: IAutoMovieMotionFrameTarget;
  /**
   * How the effector faces the frame, as for a goal. `contact` opposes their
   * normals. `frame` makes them coincide. If the stage inherits the preceding
   * goal's effector, it also inherits that goal's alignment; otherwise it
   * defaults to `frame`.
   */
  align?: IAutoMovieMotionHumanEffectorGoal["align"];
  /** The contact held while tracing; none for free space. */
  contact?: IAutoMovieMotionContactFreedom;
  /** The instant the trace starts. */
  start: Instant;
  /** The instant it ends. */
  end: Instant;
}
