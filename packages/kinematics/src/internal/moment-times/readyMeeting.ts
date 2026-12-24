import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";

/**
 * The seconds at which what somebody can cover may jump.
 *
 * Before it leaves it covers nothing. Before its speed can have become that at the end it
 * meets nothing. A wish that asks the same time for every distance covers nothing before that
 * time and everything after it.
 */
export function readyMeeting(
  { leaves, start, end, acceleration, braking, wants }: AutoMovieKinematicsMeetingTime.IGoer,
): readonly number[] {
  const rate: number | null = end > start ? acceleration : braking;
  return [
    leaves,
    leaves + (rate === null ? 0 : Math.abs(end - start) / rate),
    leaves + (wants?.seconds ?? 0),
  ];
}
