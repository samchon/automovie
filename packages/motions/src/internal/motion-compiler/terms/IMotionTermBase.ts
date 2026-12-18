import type { AutoMovieHumanoidBone } from "@automovie/interface";

import type { IMotionTermInterval } from "./IMotionTermInterval";
import type { IMotionTermReads } from "./IMotionTermReads";

/**
 * What every term states: where it comes from, how firmly it holds, when, what
 * it may move and what it reads.
 *
 * The form is TrajOpt's `TermInfo` in `problem_description.hpp`.
 */
export interface IMotionTermBase<Instant extends string = string> {
  /** The address of the operand that states the term, for refusals. */
  readonly path: string;

  /**
   * Whether the outcome is required or preferred: TrajOpt's `TT_CNT` and
   * `TT_COST`. A goal, a contact and a margin are constraints. A pole or a
   * natural posture is a cost.
   */
  readonly role: "constraint" | "cost";

  /** When it holds. */
  readonly interval: IMotionTermInterval<Instant>;

  /**
   * The bones its solution may move. Every other bone is fixed for it, as
   * TrajOpt's `BasicInfo::fixed_dofs` are.
   */
  readonly bones: readonly AutoMovieHumanoidBone[];

  /** The props its solution moves with those bones; none when absent. */
  readonly props?: readonly string[];

  /** What its solution depends on. */
  readonly reads: IMotionTermReads;
}
