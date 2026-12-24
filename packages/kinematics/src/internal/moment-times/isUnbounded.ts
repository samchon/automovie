import type { AutoMovieKinematicsMeetingTime } from "../../services/AutoMovieKinematicsMeetingTime";

/** Whether nothing that is stated bounds how fast somebody goes. */
export function isUnbounded(
  { speed, acceleration, braking, wants }: AutoMovieKinematicsMeetingTime.IGoer,
): boolean {
  return speed === null &&
    acceleration === null &&
    braking === null &&
    wants === null;
}
