import type {
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionTransformTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { countMotionWork } from "./countMotionWork";
import type { MotionTrace } from "./MotionTrace";

/** Attribute every transform evaluation, including an internal composition read, to its producer. */
export function traceMotionFrame(
  trace: MotionTrace,
  generation: number,
  origin: IAutoMovieMotionOccurrence,
  frame: IAutoMovieMotionTransformTrack,
): IAutoMovieMotionTransformTrack {
  return {
    ...frame,
    at(time: number): IAutoMovieRigidTransform {
      countMotionWork(trace, generation, origin, "sample");
      return frame.at(time);
    },
  };
}
