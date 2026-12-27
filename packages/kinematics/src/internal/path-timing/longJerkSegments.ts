import type { IJerkCourse } from "./IJerkCourse";
import type { IStraightLimits } from "./IStraightLimits";
import type { ITimingReach } from "./ITimingReach";
import type { ITimingSegment } from "./ITimingSegment";
import type { ITimingStretch } from "./ITimingStretch";
import { evenSegments } from "./evenSegments";
import { scaleSeconds } from "./scaleSeconds";

/**
 * The parts of a course that has more time than the fastest one, in closed form.
 *
 * From rest to rest it is the fastest course at a slower pace. With a speed at an end it is one
 * ramp to a speed between both ends and one from it. Each ramp has half of the time, which is the
 * least change of acceleration, or less where the speed between them would go back or pass its
 * limit. So every duration has a course.
 *
 * @param fastest The course of the least duration.
 * @param duration Seconds, above those of the fastest course.
 * @returns The parts, and the limit that they exceed the most, or `null` when they keep all.
 */
export function longJerkSegments(
  limits: IStraightLimits,
  stretch: ITimingStretch,
  fastest: IJerkCourse,
  duration: number,
): longJerkSegments.ICourse {
  const { from, to, start, end }: ITimingStretch = stretch;
  if (start === 0 && end === 0) {
    const longer: number = duration / fastest.seconds;
    return {
      segments: fastest.segments.map(
        ({ seconds, acceleration, jerk }: ITimingSegment): ITimingSegment => ({
          seconds: seconds * longer,
          acceleration: acceleration / (longer * longer),
          jerk: jerk / (longer * (longer * longer)),
        }),
      ),
      beyond: null,
    };
  }
  const mean: number = (start + end) / 2;
  const rate: number = (to - from) / duration;
  const ramp: number = duration * Math.min(
    1 / 2,
    rate / mean,
    limits.speed < Infinity && limits.speed > mean ? (limits.speed - rate) / (limits.speed - mean) : 1 / 2,
  );
  const segments: readonly ITimingSegment[] = evenSegments(
    stretch,
    ramp,
    duration,
  );
  let beyond: ITimingReach | null = null;
  const read = (reach: ITimingReach): void => {
    if (scaleSeconds(reach) > (beyond === null ? 1 : scaleSeconds(beyond)))
      beyond = reach;
  };
  for (const { acceleration, jerk } of segments) {
    read({
      track: limits.jerkTrack,
      by: "jerk",
      ratio: Math.abs(jerk) / limits.jerk,
    });
    if (acceleration > 0)
      read({ track: limits.gainTrack, by: "acceleration", ratio: acceleration / limits.gain });
    if (acceleration < 0)
      read({ track: limits.brakingTrack, by: "braking", ratio: -acceleration / limits.braking });
  }
  return { segments, beyond };
}

/** The result of {@link longJerkSegments}. */
export declare namespace longJerkSegments {
  /** A course and what it exceeds. */
  export interface ICourse {
    readonly segments: readonly ITimingSegment[];

    /** The limit that asks for the most time more, or `null` when all are kept. */
    readonly beyond: ITimingReach | null;
  }
}
