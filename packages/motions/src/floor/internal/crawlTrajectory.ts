import {
  AutoMovieEngineKeyframeSearch,
  AutoMovieEngineMotionSampling,
  AutoMovieEngineVector3,
} from "@automovie/engine";
import type {
  IAutoMovieMotionHumanCrawl,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Prepare every footprint and swing boundary once and return the original
 * minimum-jerk trajectory, with a parabolic vertical lift during the swing.
 */
export function crawlTrajectory(
  props: crawlTrajectory.IProps,
): (limb: IAutoMovieMotionHumanCrawl.Limb) => (t: number) => IAutoMovieVector3 {
  const trajectories: Partial<
    Record<IAutoMovieMotionHumanCrawl.Limb, ITrajectory>
  > = {};
  for (const limb of props.limbs) {
    const points: IAutoMovieVector3[] = [];
    const intervals: IInterval[] = [];
    const print: (cycle: number) => IAutoMovieVector3 = props.print(limb);
    const lift: (cycle: number) => number = props.lift(limb);
    for (let k: number = 0; k <= props.cycles; k++) {
      points.push(print(k));
      if (k === 0) continue;
      const start: number = lift(k);
      // The swing's line from the print it leaves to the one it lands on.
      intervals.push({
        start,
        end: start + props.swing,
        line: AutoMovieEngineVector3.prepareLerp(points[k - 1]!, points[k]!),
      });
    }
    trajectories[limb] = {
      points,
      intervals,
      height: limb.endsWith("Hand") ? props.handLift : props.kneeLift,
    };
  }
  const swing: number = props.swing;
  return (
    limb: IAutoMovieMotionHumanCrawl.Limb,
  ): ((t: number) => IAutoMovieVector3) => {
    const trajectory: ITrajectory = trajectories[limb]!;
    // The first swing that has not ended by a time.
    const swingAt: (t: number) => number =
      AutoMovieEngineKeyframeSearch.prepareFirstAfter(
        trajectory.intervals.length,
        (index: number): number => trajectory.intervals[index]!.end,
      );
    return (t: number): IAutoMovieVector3 => {
      const lo: number = swingAt(t);
      if (lo === trajectory.intervals.length)
        return { ...trajectory.points[lo]! };
      const interval: IInterval = trajectory.intervals[lo]!;
      if (t < interval.start) return { ...trajectory.points[lo]! };

      const p: number = (t - interval.start) / swing;
      const at: IAutoMovieVector3 = interval.line(
        AutoMovieEngineMotionSampling.minimumJerkShare(p),
      );
      return { ...at, y: at.y + 4 * trajectory.height * p * (1 - p) };
    };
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
    /*
     * Limbs in the gait.
     */
    limbs: readonly IAutoMovieMotionHumanCrawl.Limb[];

    /*
     * Positive integer count of authored cycles.
     */
    cycles: number;

    /*
     * World-metre footprint of a limb after its numbered swing, with cycle zero
     * the entry print. The returned point stays unchanged while this prepared
     * trajectory owns it.
     */
    print(
      limb: IAutoMovieMotionHumanCrawl.Limb,
    ): (cycle: number) => IAutoMovieVector3;

    /*
     * Seconds of each numbered liftoff, one through cycles. For each limb these
     * times strictly increase, with the same positive swing duration.
     */
    lift(limb: IAutoMovieMotionHumanCrawl.Limb): (cycle: number) => number;

    /*
     * Positive seconds from liftoff to touchdown.
     */
    swing: number;

    /*
     * Palm's swing height, metres.
     */
    handLift: number;

    /*
     * Knee's swing height, metres.
     */
    kneeLift: number;
  }
}

/*
 * A swing's unchanged event seconds.
 */
interface IInterval {
  /*
   * Liftoff, included in swing.
   */
  start: number;
  /*
   * Touchdown, excluded from swing.
   */
  end: number;
  /*
   * The line between the swing's two prints, by the ratio of the swing.
   */
  line: (ratio: number) => IAutoMovieVector3;
}

/*
 * One limb's prepared immutable gait data.
 */
interface ITrajectory {
  /*
   * World-metre prints, from entry through the final cycle.
   */
  points: IAutoMovieVector3[];
  /*
   * Increasing swing windows.
   */
  intervals: IInterval[];
  /*
   * Metres of vertical lift.
   */
  height: number;
}
