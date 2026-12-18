import type {
  IAutoMovieMotionFrameTarget,
  IAutoMovieMotionHumanBase,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/** A route to plan, with the stance it sets out from and a frame it stops on. */
export interface IHumanRouteMeasure extends IAutoMovieMotionHumanBase.IRoute {
  /** The standing posture the route sets out from; the action's entry when absent. */
  stance?: IAutoMovieMotionHumanPosture;

  /**
   * The floor frame the body stops on before it walks on to the target. The
   * route passes its `via` frames before this one. One leg when absent.
   */
  pass?: IAutoMovieMotionFrameTarget;
}
