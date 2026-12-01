import { AutoMovieEngineVector3, AutoMovieEngineMotionSampling } from "@automovie/engine";
import type {
  IAutoMovieEntry,
  IAutoMovieMotionHumanCrawl,
  IAutoMovieVector3,
} from "@automovie/interface";

/*
 * Prepare every footprint and swing boundary once and return the original
 * minimum-jerk trajectory, with a parabolic vertical lift during the swing.
 */
export function crawlTrajectory(
  props: crawlTrajectory.IProps,
): (
  limb: IAutoMovieMotionHumanCrawl.Limb,
  seconds: number,
) => IAutoMovieVector3 {
  const trajectories: IAutoMovieEntry<IAutoMovieMotionHumanCrawl.Limb, ITrajectory>[] = [];
  for (const limb of props.limbs) {
    const points: IAutoMovieVector3[] = [];
    const intervals: IInterval[] = [];
    for (let k: number = 0; k <= props.cycles; k++) {
      points.push(props.print(limb, k));
      if (k === 0) continue;
      const from: number = props.lift(limb, k);
      intervals.push({ from, to: from + props.swing });
    }
    {
const at: number = trajectories.findIndex((entry: IAutoMovieEntry<IAutoMovieMotionHumanCrawl.Limb, ITrajectory>): boolean => entry.key === limb);
const next: IAutoMovieEntry<IAutoMovieMotionHumanCrawl.Limb, ITrajectory> = { key: limb, value: {
      points,
      intervals,
      height: limb.endsWith("Hand") ? props.handLift : props.kneeLift,
    } };
if (at < 0) trajectories.push(next);
else trajectories[at] = next;
}
  }
  const swing: number = props.swing;
  return (
    limb: IAutoMovieMotionHumanCrawl.Limb,
    seconds: number,
  ): IAutoMovieVector3 => {
    const trajectory: ITrajectory = trajectories.find((entry: IAutoMovieEntry<IAutoMovieMotionHumanCrawl.Limb, ITrajectory>): boolean => entry.key === limb)!.value;
    let lo: number = 0;
    let hi: number = trajectory.intervals.length;
    while (lo < hi) {
      const mid: number = Math.floor((lo + hi) / 2);
      if (seconds < trajectory.intervals[mid]!.to) hi = mid;
      else lo = mid + 1;
    }
    if (lo === trajectory.intervals.length) return { ...trajectory.points[lo]! };
    const interval: IInterval = trajectory.intervals[lo]!;
    if (seconds < interval.from) return { ...trajectory.points[lo]! };

    const p: number = (seconds - interval.from) / swing;
    const at: IAutoMovieVector3 = AutoMovieEngineVector3.lerp(
      trajectory.points[lo]!,
      trajectory.points[lo + 1]!,
      AutoMovieEngineMotionSampling.minimumJerkShare(p),
    );
    return { ...at, y: at.y + 4 * trajectory.height * p * (1 - p) };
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
      cycle: number,
    ): IAutoMovieVector3;

    /*
     * Seconds of each numbered liftoff, one through cycles. For each limb these
     * times strictly increase, with the same positive swing duration.
     */
    lift(limb: IAutoMovieMotionHumanCrawl.Limb, cycle: number): number;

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
  from: number;
  /*
   * Touchdown, excluded from swing.
   */
  to: number;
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
