import type {
  AutoMovieCompilerSide,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { IMeasureOpen } from "./IMeasureOpen";

/**
 * The answer of a measure where a body does not exist, or `null` where it does.
 *
 * The begin of an interval belongs to it from the right, and its end from the left.
 * A span between cuts needs the body throughout, even if it exists at the first point.
 */
export function missingBody(
  body: IAutoMovieStagedBody,
  second: number,
  side: AutoMovieCompilerSide,
  until: number = second,
): IMeasureOpen | null {
  const present: boolean = body.exists.some(({ start, end }) =>
    until > second
      ? start <= second && until <= end
      : side === "right"
        ? (start <= second && second < end) || (start === end && second === start)
        : start < second && second <= end,
  );
  return present
    ? null
    : { type: "open", missing: `body ${body.id}`, halve: false };
}
