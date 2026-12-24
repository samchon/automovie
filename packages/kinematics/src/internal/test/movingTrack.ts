import type { IAutoMovieMotionInterval, IAutoMovieResolvedFrame, IAutoMovieVector3 } from "@automovie/interface";

import type { AutoMovieKinematicsFrameReading } from "../../services/AutoMovieKinematicsFrameReading";

/** Lead a frame of another movement or on a loose part evenly from the origin of the world, without a turn. */
export function movingTrack(
  frame: IAutoMovieResolvedFrame,
  velocity: IAutoMovieVector3,
  interval: IAutoMovieMotionInterval,
): AutoMovieKinematicsFrameReading.ITrack {
  if (frame.type === "fixed") throw new Error("A frame on a link has no track of its own.");
  const times: Float64Array = Float64Array.of(interval.start, interval.end);
  const { x, y, z } = velocity;
  return {
    frame, interval,
    place: { kind: "place", width: 3, times, coefficients: Float64Array.from([x, y, z].flatMap((rate) => [0, rate, 0, 0])) },
    attitude: { kind: "attitude", width: 4, times, coefficients: Float64Array.from([0, 0, 0, 1].flatMap((value) => [value, 0, 0, 0])) },
  };
}
