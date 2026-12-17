import type { IAutoMovieMotionHumanPreparedPart } from "@automovie/interface";

export function constrainedMeetingBearing(
  part: IAutoMovieMotionHumanPreparedPart,
): boolean {
  return (
    part.contacts.length !== 0 || part.inputs.length !== 0 ||
    part.limits.length !== 0 || part.forces.length !== 0
  );
}
