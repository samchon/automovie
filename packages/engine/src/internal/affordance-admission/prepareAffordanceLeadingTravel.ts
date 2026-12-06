import type {
  IAutoMovieAffordanceCoupling,
  IAutoMovieAffordanceTravelRange,
} from "@automovie/interface";

import { prepareEndpoint } from "./prepareEndpoint";
import { prepareInterpolateAffordanceTravel } from "./prepareInterpolateAffordanceTravel";
import { readFollowedTable } from "./readFollowedTable";
import { usableSpan } from "./usableSpan";

/** Prepare a coupling's inverse and the forward images of its legal bounds. */
export function prepareAffordanceLeadingTravel(
  follows: IAutoMovieAffordanceCoupling,
  domain?: IAutoMovieAffordanceTravelRange.IResult,
): (follower: number) => number | null {
  if (follows.type === "ratio") {
    const { ratio } = follows;
    if (ratio === 0) return (): null => null;
    const endpoint =
      domain === undefined
        ? undefined
        : prepareEndpoint(
            (leader) => ratio * leader,
            domain,
            Math.sign(ratio),
          );
    return (follower): number | null => {
      const end: number | null | undefined = endpoint?.(follower);
      if (end !== undefined) return end;
      const leader: number = follower / ratio;
      // A quotient whose forward image overflows cannot recover the request.
      return Math.abs(ratio * leader) !== Infinity ? leader : null;
    };
  }
  const table: readonly IAutoMovieAffordanceCoupling.IPoint[] =
    follows.table.map(({ leader, follower }) => ({ leader, follower }));
  if (table.length < 2) return (): null => null;
  const first = table[0]!;
  const last = table[table.length - 1]!;
  const direction: number = Math.sign(last.follower - first.follower);
  if (direction === 0) return (): null => null;
  const segments: ((follower: number) => number)[] = [];
  for (let k: number = 1; k < table.length; k++) {
    const previous = table[k - 1]!;
    const row = table[k]!;
    const inputSpan: number = usableSpan(previous.leader, row.leader);
    const outputSpan: number =
      direction * usableSpan(previous.follower, row.follower);
    // Interpolation divides by both spans, so each must be positive and
    // bounded for the strictly monotone segment to invert.
    if (
      inputSpan <= 0 ||
      inputSpan === Infinity ||
      outputSpan <= 0 ||
      outputSpan === Infinity
    )
      return (): null => null;
    segments.push(
      prepareInterpolateAffordanceTravel(
        previous.follower,
        row.follower,
        previous.leader,
        row.leader,
      ),
    );
  }
  const endpoint =
    domain === undefined
      ? undefined
      : prepareEndpoint(
          (leader) => readFollowedTable(table, leader),
          domain,
          direction,
        );
  return (follower): number | null => {
    const end: number | null | undefined = endpoint?.(follower);
    if (end !== undefined) return end;
    if (
      direction * (follower - first.follower) < 0 ||
      direction * (follower - last.follower) > 0
    )
      return null;
    if (follower === first.follower) return first.leader;
    if (follower === last.follower) return last.leader;

    // Strictly monotone outputs bracket one segment, even for decreasing maps.
    let low: number = 0;
    let high: number = table.length - 1;
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      if (direction * (table[middle]!.follower - follower) <= 0) low = middle;
      else high = middle;
    }
    const { leader: x0, follower: y0 } = table[low]!;
    const { leader: x1, follower: y1 } = table[high]!;
    if (follower === y0) return x0;
    if (follower === y1) return x1;
    const leader: number = segments[low]!(follower);
    // An interpolated leader that overflowed binary64 is not a travel.
    return Math.abs(leader) !== Infinity ? leader : null;
  };
}
