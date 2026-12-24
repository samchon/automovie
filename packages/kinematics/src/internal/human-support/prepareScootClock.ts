import {
  AutoMovieGeometryGravity as Gravity,
  AutoMovieGeometryMotionSampling as Sampling,
} from "@automovie/geometry";
import type { IAutoMovieBodyMeasure } from "@automovie/interface";

import type { IHumanAction } from "../human-action/IHumanAction";

/** Measure the shift from the seated pendulum and the lateral foot support. */
export function prepareScootClock(
  part: Extract<IHumanAction.Part, { type: "scoot" }>,
  measure: (name: keyof IAutoMovieBodyMeasure) => number | undefined,
) {
  const { by, times } = part.props;
  const shank = measure("shank"), ankle = measure("ankleHeight"), breadth = measure("footBreadth");
  if (
    !shank ||
    !ankle ||
    !breadth ||
    !(by >
    0) ||
    !Number.isFinite(by + shank + ankle + breadth)
  )
    return;
  // IHMC 4d2cfccb capturePoint/CapturePointTools.java:39-50 and
  // CapturePointToolsTest.java:22-48. Use the pendulum time constant
  // for load transfer and recovery. During translation, keep the peak
  // velocity contribution to the capture point within a half footprint.
  const tau = Math.sqrt((shank + ankle) / Gravity.STANDARD);
  const peak = Sampling.prepareMinimumJerk().rate(0.5);
  const transfer = peak * by * tau / (breadth / 2);
  return {
    seconds: tau + transfer + tau,
    anchors: { [times.seatOff]: tau, [times.seatContact]: tau + transfer },
  };
}
