import type {
  IAutoMovieValidatePose,
  IAutoMovieViolationAppendRotationSink,
} from "@automovie/interface";

import type { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import { prepareValidatePose } from "./prepareValidatePose";

/** Validate one pose against its skeleton, using the supplied violation sink when present. */
export function validatePose<
  Sink extends IAutoMovieViolationAppendRotationSink,
>(props: IAutoMovieValidatePose.IInjectedProps<Sink>): Sink;
export function validatePose(
  props: IAutoMovieValidatePose.IInput & {
    collector?: AutoMovieCoreViolationCollector;
  },
): AutoMovieCoreViolationCollector;
export function validatePose(
  props: IAutoMovieValidatePose.IInput & {
    collector?: IAutoMovieViolationAppendRotationSink;
  },
): IAutoMovieViolationAppendRotationSink {
  return prepareValidatePose(props.skeleton)(props);
}
