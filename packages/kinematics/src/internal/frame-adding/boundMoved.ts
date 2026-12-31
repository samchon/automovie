import type { AutoMovieKinematicsMotionAddition } from "../../services/AutoMovieKinematicsMotionAddition";
import { boundFrameCurves } from "../curve-writing/boundFrameCurves";
import { listCurveKnots } from "../mass-movement/listCurveKnots";
import type { IMovedFrame } from "./IMovedFrame";
import type { IMovedSource } from "./IMovedSource";
import { listActive } from "./listActive";

/** Bound how fast `movedAt` moves what additions want, between the knots of its curves. */
export function boundMoved(
  frames: readonly IMovedFrame[],
  sources?: ReadonlyMap<IMovedFrame, IMovedSource>,
): AutoMovieKinematicsMotionAddition.IRaisedBounds {
  return {
    knots: frames.flatMap((frame) => {
      const { interval, targets, curves } = frame;
      return [
      ...(sources?.get(frame)?.cuts ?? []),
      interval.start,
      interval.end,
      // One frame goes over to another addition where the first one ends.
      ...targets.flatMap((one) => [one.interval.start, one.interval.end]),
      ...listCurveKnots(curves.place, interval.start, interval.end),
      ...listCurveKnots(curves.attitude, interval.start, interval.end),
      ];
    }),
    rates: (start, end) => listActive(frames, start, "right").map(({ frame }) => {
      const source = sources?.get(frame);
      if (source) return source.rates(start, end);
      return boundFrameCurves(frame.curves.place, frame.curves.attitude, { start, end });
    }),
  };
}
