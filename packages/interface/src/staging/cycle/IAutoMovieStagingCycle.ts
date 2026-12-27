import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieFrameOffset } from "../term/IAutoMovieFrameOffset";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingCycleEnd } from "./IAutoMovieStagingCycleEnd";
import type { IAutoMovieStagingCyclePeriod } from "./IAutoMovieStagingCyclePeriod";

/**
 * Statements that repeat.
 *
 * Ids inside a cycle belong to it, and a reference from outside names the pass.
 * Every pass starts from what the pass before it left. A cycle ends with the
 * latest end of its members in the last pass.
 */
export interface IAutoMovieStagingCycle extends IAutoMovieCompilerNode {
  /** The variant. */
  readonly type: "cycle";

  /** When the first pass begins. */
  readonly from: IAutoMovieInstantReference;

  /** How often it runs. */
  readonly until: IAutoMovieStagingCycleEnd;

  /** Seconds of one pass. */
  readonly period: IAutoMovieStagingCyclePeriod;

  /**
   * The groups that repeat.
   *
   * @minItems 1
   */
  readonly members: readonly IAutoMovieStagingCycle.IMember[];

  /**
   * Where the next pass lies: every place that a member states in the world or in
   * the frame `in` moves by this step from pass to pass. Absent, every pass is at
   * the same place.
   */
  readonly shift?: IAutoMovieStagingCycle.IShift;
}
export namespace IAutoMovieStagingCycle {
  /** One group with its place in the pass. */
  export interface IMember {
    /**
     * Share of a period by which the group runs later than the pass.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly phase: number;

    /**
     * The statements. An edge on the id of this cycle is the begin or the end of
     * the present pass, moved by `phase`. The other moments of the group are the
     * instants that it declares.
     */
    readonly statements: readonly IAutoMovieStagingStatement[];

    /** Symmetries through which the group is read, by the body they belong to. */
    readonly symmetries?: readonly IAutoMovieStagingCycle.ISymmetry[];

    /**
     * Statements active before this member's first pass begins, spanning from the
     * cycle's start to pass 0 of this member. Omitted automatically when `phase` is 0.
     */
    readonly before?: readonly IAutoMovieStagingStatement[];

    /**
     * Statements active after this member's last pass ends, spanning from the end of
     * this member's final pass to the end of the cycle. Omitted automatically when
     * this member ends at the cycle's end.
     */
    readonly after?: readonly IAutoMovieStagingStatement[];
  }

  /** A symmetry of one body's rig. */
  export interface ISymmetry {
    /** The body. */
    readonly body: string;

    /** Id of the symmetry. */
    readonly symmetry: string;
  }

  /** The step from one pass to the next. */
  export interface IShift {
    /** The frame in which the step is stated. */
    readonly in: IAutoMovieFrameReference;

    /** The step. */
    readonly by: IAutoMovieRigidTransform;

    /** Added to the place of `by`, for lengths that depend on a body. Absent, nothing. */
    readonly shift?: IAutoMovieFrameOffset.IShift;
  }
}
