import type {
  IAutoMovieMotionInterval,
  IAutoMovieStagedCurve,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";
import { AutoMovieKinematicsMeetingTime } from "@automovie/kinematics";

import { standCurve } from "./standCurve";

/** Seconds between two readings of a way, one picture of a film at 60 a second. */
const STEP: number = 1 / 60;

/**
 * Find when something that moves is met, by the distance over the speed and one correction.
 *
 * The way to where the target is at the leaving takes some time, and the way to where it is by then
 * takes another. Both times on a straight line tell where the two agree, which is exact for a target at
 * an even speed and a goer at an even speed. There the target is read once more. If the way to
 * it takes longer than that, the meeting comes as much later.
 *
 * A target that runs away faster than anybody follows is met at the end of the time, and that is told.
 *
 * @param interval No meeting outside of these seconds counts.
 * @param read Where the target is at a second, and how fast it goes along the way to it.
 */
export function meetMoving({ goers, interval, leaves, read, tolerance }: {
  readonly leaves: number;
  readonly interval: IAutoMovieMotionInterval;
  readonly tolerance: number;
  readonly read: (second: number) => IAutoMovieStagingResult<ITargetReading>;
  /** Who goes there, by the speed at which they arrive. */
  readonly goers: (end: number) => AutoMovieKinematicsMeetingTime.IProps["goers"];
}): IAutoMovieStagingResult<AutoMovieKinematicsMeetingTime.IMeeting, AutoMovieKinematicsMeetingTime.IMeeting | null> {
  /** The time that the way to a place takes, as if the target stood there. */
  const reach = (
    { at }: ITargetReading,
    start: number,
    end: number,
  ): ReturnType<typeof AutoMovieKinematicsMeetingTime.find> => {
    const time: IAutoMovieMotionInterval = { start, end: Math.max(start, interval.end) };
    const target: IAutoMovieStagedCurve = standCurve("place", [at.x, at.y, at.z], time);
    return AutoMovieKinematicsMeetingTime.find({ target, goers: goers(end), interval: time, step: STEP, tolerance });
  };

  const begin: IAutoMovieStagingResult<ITargetReading> = read(leaves);
  if (!begin.success) return { ...begin, value: null };
  const first: number = reach(begin.value, leaves, 0).value.second;
  const then: IAutoMovieStagingResult<ITargetReading> = read(first);
  if (!then.success) return { ...then, value: null };
  const { faced } = then.value;
  const second: number = reach(then.value, leaves, faced).value.second;
  /** Seconds by which the way grows for each second that passes. */
  const growth: number = first === leaves ? 0 : (second - first) / (first - leaves);
  const guess: number = growth < 1
    ? first + (second - first) / (1 - growth)
    : interval.end;
  const agreed: number = Math.max(interval.start, Math.min(interval.end, guess));
  const there: IAutoMovieStagingResult<ITargetReading> = read(agreed);
  return there.success
    ? reach(there.value, agreed, there.value.faced)
    : { ...there, value: null };
}

/** A target at one second. */
interface ITargetReading {
  readonly at: IAutoMovieVector3;

  /** Its speed along the way to it, metres per second, 0 where it stands or comes nearer. */
  readonly faced: number;
}
