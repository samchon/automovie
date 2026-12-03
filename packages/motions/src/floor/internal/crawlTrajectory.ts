import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";

/*
 * Prepare every footprint and swing boundary once and return the original
 * minimum-jerk trajectory, with a parabolic vertical lift during the swing.
 */
export function crawlTrajectory(
  props: crawlTrajectory.IProps,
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

/*
 * Prepared support trajectories for a crawl. Footprints and exact swing boundaries
 * belong to its finite authored cycle list, and time queries search that list.
 */
export namespace crawlTrajectory {
  /*
   * A finite authored support schedule.
   */
  export interface IProps {
    /** The entry print in world metres. */
    first: IAutoMovieVector3;

    /*
     * World-metre footprint of a limb after its numbered swing, with cycle zero
     * the entry print. The returned point stays unchanged while this prepared
     * trajectory owns it.
     */
    print: (cycle: number) => IAutoMovieVector3;

    /*
     * Seconds of each numbered liftoff, one through cycles. For each limb these
     * times strictly increase, with the same positive swing duration.
     */
    swings: readonly ISwing[];

    /*
     * Positive seconds from liftoff to touchdown.
     */
    swing: number;

    /** This limb's vertical swing height in metres. */
    height: number;
  }

  /** The start and end of one swing in action seconds. */
  export interface ISwing {
    start: number;
    end: number;
  }
}

/*
 * A swing's unchanged event seconds.
 */
interface IInterval extends crawlTrajectory.ISwing {
  /*
   * The line between the swing's two prints, by the ratio of the swing.
   */
  line: (ratio: number) => IAutoMovieVector3;
}
