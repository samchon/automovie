import type { IAutoMovieCompilerNode } from "../../compiler/IAutoMovieCompilerNode";
import type { IAutoMovieRigidTransform } from "../../geometry/primitive/IAutoMovieRigidTransform";
import type { IAutoMovieStagingStatement } from "../IAutoMovieStagingStatement";
import type { IAutoMovieFrameReference } from "../term/IAutoMovieFrameReference";
import type { IAutoMovieInstantReference } from "../term/IAutoMovieInstantReference";
import type { IAutoMovieStagingCycleEnd } from "./IAutoMovieStagingCycleEnd";
import type { IAutoMovieStagingCyclePeriod } from "./IAutoMovieStagingCyclePeriod";

/**
 * Statements that repeat.
 *
 * Ids inside a cycle belong to it, and a reference from outside names the pass.
 * Every pass starts from what the pass before it left.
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
   * Where the next pass lies: all frames that `of` places move by this
   * transform from pass to pass. Absent, every pass is at the same place.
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
     * The statements. The moments `begin` and `end` of the group are those of
     * the instant statements that it declares, bounded by the period.
     */
    readonly statements: readonly IAutoMovieStagingStatement[];

    /** Symmetries through which the group is read, by the body they belong to. */
    readonly symmetries?: readonly IAutoMovieStagingCycle.ISymmetry[];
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
  }
}
