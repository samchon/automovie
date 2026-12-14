import type { IAutoMovieViolationAppendRotationSink } from "@automovie/interface";

import { AutoMovieCoreViolationCollector } from "../validation-diagnostics/AutoMovieCoreViolationCollector";
import type { IPreparedPoseInput } from "./IPreparedPoseInput";

export interface IValidatePreparedPose {
  <Sink extends IAutoMovieViolationAppendRotationSink>(
    props: IPreparedPoseInput & { collector: Sink },
  ): Sink;
  (
    props: IPreparedPoseInput & { collector?: AutoMovieCoreViolationCollector },
  ): AutoMovieCoreViolationCollector;
  (
    props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
  ): IAutoMovieViolationAppendRotationSink;
}
