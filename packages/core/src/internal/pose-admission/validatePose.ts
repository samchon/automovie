import type { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type {
  IAutoMovieValidatePose,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import { prepareValidatePose } from "./prepareValidatePose";

/** Validate one pose against its skeleton, using the supplied violation sink when present. */
export function validatePose<
  Sink extends IAutoMovieViolationAppendRotationSink,
>(props: IAutoMovieValidatePose.IInjectedProps<Sink>): Sink;
export function validatePose(
  props: IAutoMovieValidatePose.IInput & {
    collector?: AutoMovieGeometryViolationCollector;
  },
): AutoMovieGeometryViolationCollector;
export function validatePose(
  props: IAutoMovieValidatePose.IInput & {
    collector?: IAutoMovieViolationAppendRotationSink;
  },
): IAutoMovieViolationAppendRotationSink {
  return prepareValidatePose(props.skeleton)(props);
}
