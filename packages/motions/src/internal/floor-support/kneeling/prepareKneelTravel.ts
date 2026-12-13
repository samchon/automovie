import { AutoMovieEngineMotionSampling } from "@automovie/engine";

import { HUMAN_FOOT_BEARING } from "../../foot-support/HUMAN_FOOT_BEARING";

/**
 * Prepare the travel and turn shared by the kneel's swinging feet.
 * The lift reaches its apex halfway through the swing. Invert its first
 * half to find when the sole clears the floor, and mirror that time at
 * landing. The minimum-jerk travel starts and ends at rest (Flash and
 * Hogan 1985). With no clear interval the full swing is available.
 * Parameter clearance: Maximum lift in metres.
 * Returns: Travel share at a linear swing time in [0, 1].
 */
export function prepareKneelTravel(clearance: number): (time: number) => number {
  const { share }: ReturnType<
    typeof AutoMovieEngineMotionSampling.prepareMinimumJerk
  > = AutoMovieEngineMotionSampling.prepareMinimumJerk();
  if (clearance <= HUMAN_FOOT_BEARING) return share;
  const margin: number =
    AutoMovieEngineMotionSampling.prepareMinimumJerkTime()(
      HUMAN_FOOT_BEARING / clearance,
    ) / 2;
  const duration: number = 1 - 2 * margin;
  return (time: number): number => share((time - margin) / duration);
}
