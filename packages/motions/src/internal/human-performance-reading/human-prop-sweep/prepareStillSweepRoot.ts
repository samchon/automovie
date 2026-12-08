import type {
  IAutoMovieMotionHumanSegment,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareHumanDisplaySpeed } from "../display/prepareHumanDisplaySpeed";

/** Certify the fixed root for the settled film window, including its end. */
export function prepareStillSweepRoot(
  person: IAutoMovieMotionHumanSegment.IPerson,
  from: number,
  to: number,
  rooted: (t: number) => IAutoMovieVector3,
): IAutoMovieVector3 | undefined {
  const { entered, ready, segments } = person;
  if (entered === undefined || ready !== undefined || to === Infinity)
    return undefined;
  const last: number = segments.at(-1)?.end ?? Infinity;
  const start: number = Math.min(from, last);
  const end: number = Math.min(to, last);
  const segment: IAutoMovieMotionHumanSegment | undefined = entered(start);
  // The settled entry lookup only moves forward. One owner at both ends
  // excludes an intervening cut. Its ending tracks would still be half-open.
  if (
    segment === undefined ||
    entered(end) !== segment ||
    segment.composed.motion.tracks.some(
      (track): boolean => track.type !== "prop" && track.end <= end,
    )
  )
    return undefined;
  const velocity: IAutoMovieVector3 | undefined = prepareHumanDisplaySpeed(
    person,
    segment,
    { start, end },
  );
  return velocity?.x === 0 && velocity.y === 0 && velocity.z === 0
    ? rooted(from)
    : undefined;
}
