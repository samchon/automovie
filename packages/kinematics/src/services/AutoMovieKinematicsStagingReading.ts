import type {
  AutoMovieStagingRank,
  IAutoMovieResolvedDecision,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { DEFAULT_RANKS } from "../internal/staging-reading/DEFAULT_RANKS";
import { locateDeclared } from "../internal/staging-reading/locateDeclared";
import { readStaging } from "../internal/staging-reading/readStaging";

/** Read a staging once, so that no later work looks up a name. */
export namespace AutoMovieKinematicsStagingReading {
  /** Work done while checking declarations, trying groups and revising pass counts. */
  export type Debit = (
    resource: "operations" | "attempts" | "renewals" | "occurrences",
    count?: number,
  ) => void;

  /** What is asked. */
  export interface IProps {
    /** The staging as it was declared. */
    readonly staging: IAutoMovieStaging;

    /**
     * The admitted rig of each body, by the body's id. `null` stands for a body
     * that has none. It is told and left out with what names it, and the rest of
     * the staging is read.
     */
    readonly rigs: Readonly<Record<string, IAutoMovieResolvedRig | null>>;

    /**
     * Groups that can be taken and passes that ran, once times and poses have
     * decided them. Of the groups the first one is taken here, or one is drawn. Its
     * statements then stand among the others. Absent, nothing is decided.
     */
    readonly decided?: readonly IAutoMovieResolvedDecision[];

    /**
     * Ids of the bodies that take their place over from an earlier motion. One that
     * exists from the begin on needs nothing here that places it. It is read without a
     * start, and whoever has its state gives it one. Absent, no body goes on.
     */
    readonly goesOn?: readonly string[];

    /** Body ids whose placement supplied a default start. A continuation or a change takes precedence. */
    readonly placementStarts?: readonly string[];
  }

  /**
   * Put numbers in place of names, unroll cycles, apply symmetries and state
   * every rank.
   *
   * What the author wrote decides the result alone; no second and no place is
   * known yet. A cycle that ends at a moment is unrolled for as many passes as
   * its bounds can need, and the moments of passes that turn out not to run are
   * dropped by the solve of the times. A repeated frame moves by the step of its
   * cycle. A drawn number depends on the seed, on its key and on what its `per`
   * names: the occurrence of the statement, the body, or the pass of the
   * innermost cycle around it, where a staging outside every cycle is one pass.
   * So an edit elsewhere never changes it.
   *
   * The first moment is the begin and the second one the end. The others follow
   * in the author's order, then by pass. An offset or a share of a time is a
   * moment of its own that durations tie to its origin. A rank that is absent
   * takes the default of its kind. A staging whose end is its begin is one still
   * pose and no error.
   *
   * Told as wrong are unknown and ambiguous names, a reference into a cycle without
   * its pass, a body that nothing places, a body that exists twice, an edge of a
   * group, a field that nothing reads, and a statement that needs a value its rig does
   * not state. So is a moment that depends on itself, through what an event reads, a
   * frame that is held at a later moment or a choice. A moment at which something is
   * only called off is no such dependence, because an event reads what lies before it.
   * A relation whose leader nothing decides is no fault: then neither side leads.
   *
   * What is wrong is mended by the least change: a number goes to the nearest one of
   * its range, a field that cannot be read is left out, then the statement that holds
   * it, and a body that nothing places stands at the origin of the world. Of two
   * statements that exclude each other the first one counts. The rest is read as if it
   * had been declared so, and its text is the `staging` of the value. All faults are
   * returned together, in the author's order and at their places in the declaration. A
   * fault that follows from what was left out names it as its cause. The value is `null`
   * only when no body is left.
   *
   * The cost grows with the occurrences of the statements. A staging with faults is
   * read again after each round of them.
   *
   * @param onOccurrence Observe each statement opened, including nested passes and new readings.
   * @param debit Count other work before it starts, independently of the reading's limits.
   */
  export function read(
    props: IProps,
    onOccurrence?: () => void,
    debit?: Debit,
  ): IAutoMovieStagingResult<IAutoMovieResolvedStaging, IAutoMovieResolvedStaging | null> {
    return readStaging(props, onOccurrence, debit);
  }

  /** What is asked about a place. */
  export interface ILocateProps {
    /** The staging that was read. */
    readonly staging: IAutoMovieResolvedStaging;

    /** Fields and numbers of lists that lead to a place in the text that was read. */
    readonly segments: readonly (string | number)[];
  }

  /**
   * Find the place in the declaration that a place in the text that was read has.
   *
   * Entries that were left out still count in the declaration, so a later finding is
   * told where the author looks for it. Without anything left out both places are one.
   */
  export function locate(
    { staging, segments }: ILocateProps,
  ): readonly (string | number)[] {
    return locateDeclared(staging.leftOut ?? [], segments);
  }

  /** What is asked about a default rank. */
  export interface IRankProps {
    /**
     * What the wish asks: a relation, a clearance, the place of a centre of mass or
     * support, or anything else.
     */
    readonly of: "relation" | "clearance" | "balance" | "other";
  }

  /**
   * Tell the rank of a wish that states none.
   *
   * These are the values that `AutoMovieStagingRank` states. Of the other wishes this
   * is the rank of the first one, and the next ones follow it one by one.
   */
  export function defaultRank({ of }: IRankProps): AutoMovieStagingRank {
    return DEFAULT_RANKS[of];
  }
}
