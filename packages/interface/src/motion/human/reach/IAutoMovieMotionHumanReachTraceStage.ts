import type { IAutoMovieMotionContactFreedom } from "../../contact/IAutoMovieMotionContactFreedom";
import type { IAutoMovieMotionFrameTarget } from "../../frame/IAutoMovieMotionFrameTarget";
import type { IAutoMovieMotionHumanEffector } from "../templates/interaction/IAutoMovieMotionHumanEffector";
import type { IAutoMovieMotionHumanEffectorGoal } from "../templates/interaction/IAutoMovieMotionHumanEffectorGoal";
import type { IAutoMovieMotionHumanTrace } from "../templates/interaction/IAutoMovieMotionHumanTrace";
import type { IAutoMovieMotionHumanPhases } from "../timing/IAutoMovieMotionHumanPhases";

/**
 * A path traced between two instants, joined to the stages around it.
 *
 * @todo Waits for the engine's attachment between two frames, with the freedoms
 *   that remain, a start and an end. Then that attachment replaces this type.
 */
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
  /**
   * The instant the trace passes each point of the path, in order; the trace's
   * own timing when absent.
   */
  times?: readonly Instant[];
}
