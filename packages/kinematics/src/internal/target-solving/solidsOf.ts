import type { AutoMovieKinematicsPoseSolve } from "../../services/AutoMovieKinematicsPoseSolve";
import { bodyOfLink } from "../frame-owners/bodyOfLink";

/**
 * Leave of some solids the pairs that one of some bodies belongs to, or `null` when there are none.
 *
 * A pose that moves neither side of a pair can do nothing for it, and its question then does not hold it.
 *
 * @param all Number of the first link of each body, also of those that `solids` leaves out.
 * @param without Bodies whose pairs are left out whatever else they belong to.
 */
export function solidsOf(
  solids: Solids,
  all: Int32Array,
  bodies: ReadonlySet<number>,
  without: ReadonlySet<number> = new Set(),
  required: ReadonlySet<number> = new Set(),
): Solids {
  if (solids === null) return null;
  const read: Set<number> = new Set();
  const pairs: NonNullable<Solids>["pairs"] = solids.pairs.filter((
    { pair, statement },
  ) => {
    const own: readonly number[] = [bodyOfLink(all, pair.a), bodyOfLink(all, pair.b)];
    const counts: boolean =
      (statement !== null && required.has(statement)) ||
      (own.some((body) => bodies.has(body)) && !own.some((
        body,
      ) => without.has(body)));
    if (counts) own.forEach((body) => read.add(body));
    return counts;
  });
  return pairs.length === 0
    ? null
    : {
        ...solids,
        pairs,
        first: all.map((begin, body) => (read.has(body) ? begin : -1)),
      };
}

type Solids = AutoMovieKinematicsPoseSolve.IProps["solids"];
