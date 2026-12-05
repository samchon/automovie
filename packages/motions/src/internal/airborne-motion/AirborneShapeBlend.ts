import type {
  IAutoMovieMotionHumanLayer,
  IAutoMovieMotionHumanPosture,
} from "@automovie/interface";

/**
 * Apply a native shape at layer-local seconds and optionally lend the
 * assembly used to place its held goals. The context supplies the performing
 * body and the weight is the layer's blend fraction. The returned posture
 * uses the input posture's frame.
 */
export type AirborneShapeBlend = (
  posture: IAutoMovieMotionHumanPosture,
  t: number,
  context: IAutoMovieMotionHumanLayer.IContext,
  weight: number,
  assembly?: IAutoMovieMotionHumanPosture.ReceiveAssembly,
) => IAutoMovieMotionHumanPosture;
