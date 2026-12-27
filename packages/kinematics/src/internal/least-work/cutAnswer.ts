import { AutoMovieGeometryCubicPieceOperations } from "@automovie/geometry";

import type { AutoMovieKinematicsBaseChecking } from "../../services/AutoMovieKinematicsBaseChecking";
import type { ICubicEvidence } from "./ICubicEvidence";
import type { IFindings } from "./IFindings";
import type { IPartFaults } from "./IPartFaults";
import { cubicDerivative } from "./cubicDerivative";

/**
 * End the answer to a requirement at a second.
 *
 * What stays untested over a time does so over each part of it, so it is cut. The numbers of a
 * miss belong to its whole time, and the search for its ends depends on the time that is asked.
 *
 * @returns Cut a previous look to its new end, or give `null` when a miss needs another reading.
 */
export function cutAnswer(): (
  answer: IFindings,
  looked: number,
  end: number,
) => IFindings | null {
  // Consecutive lower and upper bounds share the same final cubic.
  let last: IPartFaults | undefined;
  let cut: IPartFaults | undefined;
  return (answer, looked, end) => trim(answer, looked, end, (part) => {
    if (
      part.range !== undefined && part.range === last?.range && cut?.range !== undefined && Object.is(cut.end, end)
    )
      return { ...part, end, range: cut.range };
    last = part;
    cut = shorten(part, end);
    return cut;
  });
}

function trim(
  answer: IFindings,
  looked: number,
  end: number,
  clip: (part: IPartFaults) => IPartFaults,
): IFindings | null {
  if (looked <= end) return answer;
  const { violations, untested, parts }: IFindings = answer;
  // What a part has read of a held place reaches behind the end with it.
  if (
    violations.length > 0 ||
    // A clipped local bracket can lose either root and its extremum.
    untested.some((one) => one.local && one.interval.start < end && end < one.interval.end) ||
    parts?.some((one: IPartFaults): boolean => one.start < end && end < one.end && !isPlain(one))
  )
    return null;
  return {
    ...answer,
    untested: untested.flatMap((
      one,
    ): readonly AutoMovieKinematicsBaseChecking.IUntested[] => {
      const { start, end: until } = one.interval;
      if (until <= end) return [one];
      return start < end ? [{ ...one, interval: { start, end } }] : [];
    }),
    ...(parts === undefined ? {} : {
      parts: parts.flatMap((one: IPartFaults): readonly IPartFaults[] =>
        (one.end <= end ? [one] : one.start < end ? [clip(one)] : [])),
    }),
  };
}

/** The absence of a fault still holds. The greatest value may now lie beyond the cut. */
function shorten(part: IPartFaults, end: number): IPartFaults {
  const { range } = part;
  if (range === undefined) return { ...part, end };
  const seconds = end - range.start;
  const curve = range.order === 0
    ? range.coefficients
    : cubicDerivative(range.coefficients, range.order);
  const clipped: ICubicEvidence = {
    ...range,
    seconds,
    raw: AutoMovieGeometryCubicPieceOperations.cubicRange(curve, 0, 0, seconds),
  };
  return { ...part, end, range: clipped };
}

/** Whether a part tells of all of its time the same. */
function isPlain({ faults, missing, positions }: IPartFaults): boolean {
  return faults.length === 0 && missing === null && positions === undefined;
}
