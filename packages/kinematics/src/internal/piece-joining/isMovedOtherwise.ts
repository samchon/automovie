import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

import { holderLink } from "../frame-owners/holderLink";
import type { IPieceChange } from "./IPieceChange";

/**
 * Tell whether a body is somewhere else in the world at any second of a time
 * than it was before a change.
 *
 * What bears it counts as well, however many bodies hang on each other. A
 * change that only touches the border of the time counts, since that second is
 * read too. Who reads both borders from the inside alone says so.
 *
 * @param changes The changes of the curves of each body.
 * @param pieces The movement, which says what bears whom.
 * @param open Bodies that ask, so that a ring of them ends.
 */
export function isMovedOtherwise(
  staging: IAutoMovieResolvedStaging,
  changes: ReadonlyMap<number, readonly IPieceChange[]>,
  pieces: readonly IAutoMovieResolvedPieces[],
  { body, interval, root, inside = false }: IPart,
  open: readonly number[] = [],
): boolean {
  if (changes.size === 0) return false;
  const meets = (one: IAutoMovieMotionInterval): boolean =>
    inside
      ? one.start < interval.end && interval.start < one.end
      : one.start <= interval.end && interval.start <= one.end;
  if (
    changes
      .get(body)
      ?.some((one) => (one.root || !root) && meets(one.interval)) ===
    true
  )
    return true;
  const asking: readonly number[] = [...open, body];
  return pieces.some((one) => {
    if (
      one.body !== body ||
      one.holder === -1 ||
      !meets(one.interval)
    )
      return false;
    const bearer: number = holderLink(staging, body, one.holder)?.body ?? -1;
    return (
      bearer !== -1 &&
      !asking.includes(bearer) &&
      isMovedOtherwise(
        staging,
        changes,
        pieces,
        {
          body: bearer,
          interval: {
            start: Math.max(one.interval.start, interval.start),
            end: Math.min(one.interval.end, interval.end),
          },
          root: false,
          inside,
        },
        asking,
      )
    );
  });
}

/** What is asked of a body. */
interface IPart {
  /** Its number. */
  readonly body: number;

  /** The seconds, with both borders. */
  readonly interval: IAutoMovieMotionInterval;

  /** Whether only its root is asked, and none of its joints. */
  readonly root: boolean;

  /** Whether the begin is read from its right side alone and the end from its left one. Absent, both sides count. */
  readonly inside?: boolean;
}
