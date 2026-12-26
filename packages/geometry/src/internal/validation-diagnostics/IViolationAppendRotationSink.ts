import type { IAutoMovieViolationCollector } from "@automovie/interface";

/** Sink that appends violations and checks unit-quaternion rotations. */
export type IViolationAppendRotationSink = Pick<
  IAutoMovieViolationCollector,
  "push" | "unitQuaternion"
>;
