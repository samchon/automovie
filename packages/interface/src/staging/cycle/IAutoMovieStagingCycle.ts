import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieStagingNumber } from "../number/IAutoMovieStagingNumber";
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

  /**
   * Label of its passes, by which alone a reference inside one finds the ids of the pass, as
   * that of a group does. Absent, a reference finds them by their plain names.
   *
   * @minLength 1
   */
  readonly label?: string;
}
export namespace IAutoMovieStagingCycle {
  /**
   * One group with its place in the pass.
   *
   * Unkeyed phase draws and pass bindings identify the member by the first
   * nonempty list among `statements`, `before` and `after` and the least
   * statement id in that list in UTF-16 order. Members with no statements
   * share one such identity. Give their phase draws distinct keys to vary them.
   */
  export interface IMember {
    /**
     * Share of a period by which the group runs later than the pass.
     * The cycle reads it once per member before opening its passes.
     * The same share sets both the initial and final intervals.
     *
     * @minimum 0
     * @exclusiveMaximum 1
     */
    readonly phase: IAutoMovieStagingNumber;

    /**
     * The statements. An edge on the id of this cycle is the begin or the end of
     * the present pass, moved by `phase`. The other moments of the group are the
     * instants that it declares.
     */
    readonly statements: readonly IAutoMovieStagingStatement[];

    /**
     * Symmetries through which the group is read, with its `before` and its `after`, by the
     * body they belong to.
     */
    readonly symmetries?: readonly IAutoMovieStagingCycle.ISymmetry[];

    /**
     * Statements for the time from the begin of the cycle to the first pass of this
     * member, such as the stand of a foot that swings later than others. An edge on the
     * id of this cycle is the begin or the end of that time, and a place lies where `shift`
     * has it for the first pass. All `before` of a cycle are one scope with its `label`,
     * whose ids no pass and nothing outside can name. Without a `phase` there is no such
     * time, and they do not happen. Absent, nothing is stated for it.
     */
    readonly before?: readonly IAutoMovieStagingStatement[];

    /**
     * Statements for the time from the end of this member's last pass to the end of the
     * cycle. An edge on the id of this cycle is the begin or the end of that time, and a
     * place lies where `shift` has it for the last pass. All `after` of a cycle are one
     * scope with its `label`, whose ids no pass and nothing outside can name. Where the
     * member ends with the cycle there is no such time, and they do not happen. Absent,
     * nothing is stated for it.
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
