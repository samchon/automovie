import { AutoMovieEngineMotionSampling } from "@automovie/engine";

/**
 * A stepping sole rises on linear time, and travels at rest at both ends of
 * the airborne window. The bearing height bounds that window within the rise.
 */
export function prepareHumanFootSwingTiming(
  clearance: number,
  bearing: number,
): (ratio: number) => { travel: number; lift: number } {
  const { share }: AutoMovieEngineMotionSampling.IMinimumJerk =
    AutoMovieEngineMotionSampling.prepareMinimumJerk();
  const clearAt: number =
    bearing < clearance ? Math.asin(bearing / clearance) / Math.PI : 0;
  const width: number = 1 - 2 * clearAt;
  return (ratio) => {
    const u: number = Math.min(1, Math.max(0, ratio));
    return {
      travel: share(Math.min(1, Math.max(0, (u - clearAt) / width))),
      lift: clearance * Math.sin(Math.PI * u),
    };
  };
}
