import type {
  AutoMovieResolvedNumbers,
  IAutoMovieStagingMeetingLaw,
} from "@automovie/interface";

/**
 * Say which of two meetings that name the same solids counts over the other.
 *
 * A stated rank counts over none, and the smaller one over the greater. Two of one stated rank contradict each other,
 * and the law that restricts more counts: a kept distance before what holds together, that before what may only not
 * overlap, and that before a passage. Of two distances the greater one restricts more, of two depths the smaller one.
 * What is left, and everything between two without a rank, the author's order decides: the later one counts.
 *
 * @returns A positive number where `a` counts over `b`, a negative one where `b` counts over `a`.
 */
export function compareMeetings(a: compareMeetings.IStated, b: compareMeetings.IStated): number {
  if (a.rank !== b.rank) {
    if (a.rank === undefined) return -1;
    if (b.rank === undefined) return 1;
    return b.rank - a.rank;
  }
  return (a.rank === undefined ? 0 : restricts(a.law, b.law)) || a.statement - b.statement;
}
export namespace compareMeetings {
  /** What decides of one meeting. */
  export interface IStated {
    /** Number of the statement, in the order of the staging. */
    readonly statement: number;

    /** Its stated rank. */
    readonly rank?: number | undefined;

    readonly law: AutoMovieResolvedNumbers<IAutoMovieStagingMeetingLaw>;
  }
}

/** A positive number where the law of `a` restricts more than that of `b`, and 0 where neither does. */
function restricts(
  a: compareMeetings.IStated["law"],
  b: compareMeetings.IStated["law"],
): number {
  if (a.type !== b.type) return KINDS[a.type] - KINDS[b.type];
  if (a.type === "clear" && b.type === "clear")
    return a.margin === undefined || b.margin === undefined ? 0 : a.margin - b.margin;
  if (a.type === "solid" && b.type === "solid")
    return a.depth === undefined || b.depth === undefined ? 0 : b.depth - a.depth;
  return 0;
}

const KINDS: Readonly<Record<compareMeetings.IStated["law"]["type"], number>> = {
  pass: 0,
  solid: 1,
  stick: 2,
  clear: 3,
};
