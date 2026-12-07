import type { IAutoMovieViolationAppendRotationSink } from "@automovie/interface";

import { AutoMovieEngineViolationCollector } from "../validation-diagnostics/AutoMovieEngineViolationCollector";
import type { IPreparedPoseInput } from "./IPreparedPoseInput";

export interface IValidatePreparedPose {
  <Sink extends IAutoMovieViolationAppendRotationSink>(
    props: IPreparedPoseInput & { collector: Sink },
  ): Sink;
  (
    props: IPreparedPoseInput & { collector?: AutoMovieEngineViolationCollector },
  ): AutoMovieEngineViolationCollector;
  (
    props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
  ): IAutoMovieViolationAppendRotationSink;
}
