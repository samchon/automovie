import type {
  IAutoMovieMotionOccurrence,
  IAutoMovieMotionTransformTrack,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import type { MotionTrace } from "./MotionTrace";
import { countMotionWork } from "./countMotionWork";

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
