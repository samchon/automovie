import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { boundFrameCurves } from "../curve-writing/boundFrameCurves";
import type { IMovedFrame } from "./IMovedFrame";
import { listActive } from "./listActive";

/** Bound how fast `movedAt` moves what additions want, between the knots of its curves. */
export function boundMoved(
  frames: readonly IMovedFrame[],
): AutoMovieKinematicsMotionAddition.IRaisedBounds {
  return {
    knots: frames.flatMap(({ interval, targets, curves }) => [
      interval.start,
      interval.end,
      // One frame goes over to another addition where the first one ends.
      ...targets.flatMap((one) => [one.interval.start, one.interval.end]),
      ...curves.place.times,
      ...curves.attitude.times,
    ]),
    rates: (start, end) => listActive(frames, start, "right").map(({ frame: { curves } }) =>
      boundFrameCurves(curves.place, curves.attitude, { start, end })),
  };
}
