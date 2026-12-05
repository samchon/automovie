import type { ICrawlTrajectoryInput } from "./ICrawlTrajectoryInput";
import type { IAutoMovieVector3 } from "@automovie/interface";
import {
  AutoMovieEngineVector3,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineKeyframeSearch,
} from "@automovie/engine";
import type { ICrawlSwing } from "./ICrawlSwing";

/**
 * Prepare every footprint and swing boundary once and return the original
 * minimum-jerk trajectory, with a parabolic vertical lift during the swing.
 */
export function crawlTrajectory(
  props: ICrawlTrajectoryInput,
): (t: number) => IAutoMovieVector3 {
  const { first, print, swings, swing, height } = props;
  const points: IAutoMovieVector3[] = [first];
  const intervals: IInterval[] = swings.map(({ start, end }, index) => {
    const next: IAutoMovieVector3 = print(index + 1);
    const line = AutoMovieEngineVector3.prepareLerp(points[index]!, next);
    points.push(next);
    return { start, end, line };
  });
  const ease = AutoMovieEngineMotionSampling.prepareMinimumJerk().share;
  const swingAt = AutoMovieEngineKeyframeSearch.prepareFirstAfter(
    intervals.length,
    (index: number): number => intervals[index]!.end,
  );
  return (t: number): IAutoMovieVector3 => {
    const lo: number = swingAt(t);
    if (lo === intervals.length) return { ...points[lo]! };
    const interval: IInterval = intervals[lo]!;
    if (t < interval.start) return { ...points[lo]! };

    const u: number = (t - interval.start) / swing;
    const at: IAutoMovieVector3 = interval.line(ease(u));
    return { ...at, y: at.y + 4 * height * u * (1 - u) };
  };
}

/**
 * A swing's unchanged event seconds.
 */
interface IInterval extends ICrawlSwing {
  /**
   * The line between the swing's two prints, by the ratio of the swing.
   */
  line: (ratio: number) => IAutoMovieVector3;
}
