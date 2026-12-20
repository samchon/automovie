import { AutoMovieGeometryViolationCollector } from "@automovie/geometry";
import type { IAutoMovieViolationAppendRotationSink } from "@automovie/interface";

import type { IPreparedPoseInput } from "./IPreparedPoseInput";

export interface IValidatePreparedPose {
  <Sink extends IAutoMovieViolationAppendRotationSink>(
    props: IPreparedPoseInput & { collector: Sink },
  ): Sink;
  (
    props: IPreparedPoseInput & { collector?: AutoMovieGeometryViolationCollector },
  ): AutoMovieGeometryViolationCollector;
  (
    props: IPreparedPoseInput & { collector?: IAutoMovieViolationAppendRotationSink },
  ): IAutoMovieViolationAppendRotationSink;
}
