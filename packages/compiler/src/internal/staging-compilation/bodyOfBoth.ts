import type { IAutoMovieResolvedFrame } from "@automovie/interface";

import { ownersOfFrame } from "./ownersOfFrame";

/** The one body on which both sides of a contact hang, or `null`. */
export function bodyOfBoth(
  a: readonly IAutoMovieResolvedFrame[],
  b: readonly IAutoMovieResolvedFrame[],
): number | null {
  const own: readonly number[] = a.flatMap(ownersOfFrame);
  const other: readonly number[] = b.flatMap(ownersOfFrame);
  const first: number | undefined = own[0];
  return first !== undefined && other.length > 0 && [...own, ...other].every((
    body,
  ) => body === first)
    ? first
    : null;
}
