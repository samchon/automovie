import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { IFindings } from "./IFindings";
import type { IPartFaults } from "./IPartFaults";

/**
 * End the answer to a requirement at a second.
 *
 * What stays untested over a time does so over each part of it, so it is cut. The numbers of a
 * miss belong to its whole time, and the search for its ends depends on the time that is asked.
 *
 * @param looked Second up to which the answer was read.
 * @returns The answer up to there, or `null` when it reaches further and has a miss, which has to be
 *   read anew.
 */
export function cutAnswer(answer: IFindings, looked: number, end: number): IFindings | null {
  if (looked <= end) return answer;
  const { violations, untested, parts }: IFindings = answer;
  // What a part has read of a held place reaches behind the end with it.
  if (violations.length > 0 || parts?.some((one: IPartFaults): boolean => one.start < end && end < one.end && !isPlain(one))) return null;
  return {
    ...answer,
    untested: untested.flatMap((one): readonly AutoMovieKinematicsBaseChecking.IUntested[] => {
      const { start, end: until } = one.interval;
      if (until <= end) return [one];
      return start < end ? [{ ...one, interval: { start, end } }] : [];
    }),
    ...(parts === undefined ? {} : {
      parts: parts.flatMap((one: IPartFaults): readonly IPartFaults[] =>
        (one.end <= end ? [one] : one.start < end ? [{ ...one, end }] : [])),
    }),
  };
}

/** Whether a part tells of all of its time the same. */
function isPlain({ faults, missing, positions }: IPartFaults): boolean {
  return faults.length === 0 && missing === null && positions === undefined;
}
