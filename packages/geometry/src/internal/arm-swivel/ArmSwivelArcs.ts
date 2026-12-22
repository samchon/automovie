import type { IAutoMovieSwivelArcs } from "@automovie/interface";

import type { IArmSwivelLimit } from "./IArmSwivelLimit";
import type { IArmSwivelRefusal } from "./IArmSwivelRefusal";
import type { IArmSwivelUndecided } from "./IArmSwivelUndecided";

/** Where an arm's swivel keeps every joint within its range. */
export type ArmSwivelArcs =
  | ArmSwivelArcs.IFixed
  | ArmSwivelArcs.IFeasible
  | ArmSwivelArcs.IEmpty
  | ArmSwivelArcs.IUndecided;
export namespace ArmSwivelArcs {
  /** A limit is exceeded that no swivel changes, such as the elbow's flexion. */
  export interface IFixed {
    /** Discriminator. */
    readonly type: "fixed";

    /** The limits exceeded at every swivel. */
    readonly limits: readonly IArmSwivelLimit[];
  }

  /** What each joint decides over the turn. */
  export interface ISwept {
    /** The swivels each joint refuses. */
    readonly refused: readonly IArmSwivelRefusal[];

    /** The swivels left undecided. */
    readonly undecided: readonly IArmSwivelUndecided[];
  }

  /** Some swivels keep every joint within its range. */
  export interface IFeasible extends ISwept {
    /** Discriminator. */
    readonly type: "feasible";

    /**
     * The admitted arcs, degrees, sorted, each starting within the turn from
     * 0; every swivel when none is refused or undecided.
     */
    readonly arcs: readonly IAutoMovieSwivelArcs.IArc[] | "all";
  }

  /** Every swivel is proven to exceed a limit. */
  export interface IEmpty extends ISwept {
    /** Discriminator. */
    readonly type: "empty";

    /** The swivel that comes closest and the limits it exceeds. */
    readonly witness: IWitness;
  }

  /** No swivel is proven admitted, and some are left undecided. */
  export interface IUndecided extends ISwept {
    /** Discriminator. */
    readonly type: "undecided";
  }

  /**
   * The swivel whose greatest excess is least among the limits' crossings and
   * turning points, with the shoulder's least swing excess to within the
   * range-of-motion tolerance.
   */
  export interface IWitness {
    /** The swivel, degrees. */
    readonly swivel: number;

    /** The limits exceeded there, the greatest excess first. */
    readonly limits: readonly IArmSwivelLimit[];
  }
}
