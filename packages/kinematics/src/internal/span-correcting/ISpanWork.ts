import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedSpan,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { ISolvedKnot } from "./ISolvedKnot";
import type { ISwing } from "./ISwing";

/** A span that is being corrected. */
export interface ISpanWork {
  /** What is corrected. Its seconds are solved near the movement itself. */
  readonly span: IAutoMovieResolvedSpan;

  /**
   * Seconds between those, rising, that a check has asked for. They are solved near the
   * movement with the correction that the others give.
   */
  readonly between: readonly number[];

  /**
   * Seconds of the span that were the worst one of a smaller span or of an earlier check. One that nothing names is
   * solved only where the way through the others misses it.
   */
  readonly spared?: readonly number[];

  /** Seconds of the span that the last solve left to the way through the others, which met them. */
  readonly omitted?: readonly number[];

  /** Requested splits that failed to settle on the surrounding contact branch. */
  readonly unjoined?: readonly number[];

  /** Excursions at rejected contacts, restricted to the gap in which the trial failed. */
  readonly failedFolds?: readonly (IAutoMovieMotionInterval & {
    readonly second: number;
    readonly statement: number;
    readonly body: number;
    readonly axis: number;
    readonly through: number;
  })[];

  /** Poses used to join the correction, in order of time. */
  readonly knots: readonly ISolvedKnot[];

  /** The differences that came of it. */
  readonly corrections: readonly IAutoMovieResolvedPieces[];

  /** Where these leave the way between nothing and their first or last pose. */
  readonly swings: readonly ISwing[];

  /** What of these was joined otherwise than it was solved. It counts when they are played. */
  readonly findings: readonly IPasses.IFinding[];

  /** Times between its seconds that were divided elsewhere than at a bend. One that was divided twice lies in another one. */
  readonly halved: readonly IAutoMovieMotionInterval[];

  /** Neighbours still farther apart than the named joint can travel after reopening both poses once. */
  readonly unreachable?: readonly (IAutoMovieMotionInterval & {
    readonly body: number;
    readonly part: string;
    /** Another coordinate has the same display name. Reopen the knots but keep refining. */
    readonly ambiguous?: boolean;
  })[];

  /** Whether a joint limit has required a correction while dividing this span. */
  readonly jointLimited?: boolean;

  /** This refinement addresses only acceleration misses with a common pair of fixed rates. */
  readonly acceleration?: IAutoMovieMotionInterval;

  /** Gaps with measured acceleration excess whose generated tangents may be solved again. */
  readonly rateGaps?: readonly IAutoMovieMotionInterval[];

  /** Generated seconds with a measured miss of the same statement on both sides. */
  readonly missedBoth?: ReadonlyMap<number, readonly number[]>;

  /** The two measured edges of a generated run. Empty once the existing knots have been retried. */
  readonly foldRuns?: readonly (IAutoMovieMotionInterval & { readonly statement: number })[];

  /** Actual acceleration limits that led to each divided gap, in report order. */
  readonly rateLimits?: readonly {
    readonly start: number;
    readonly body: string;
    readonly part: string;
  }[];

  /**
   * The corrections of the other spans on which its seconds were solved, or `null` before the
   * first solve. While they are the same, every solved second stands.
   */
  readonly under: readonly IAutoMovieResolvedPieces[] | null;

  /**
   * Whether its corrections are those of another span that asks the same. Its knots then tell
   * their seconds alone, because every one of them was met there. Absent, it was solved.
   */
  readonly copied?: boolean;
}
