import type { IAutoMovieRigCoordinate } from "../../rig/IAutoMovieRigCoordinate";
import type { IAutoMovieModelDeclaration } from "./IAutoMovieModelDeclaration";

/**
 * A coordinate that follows another one by a formula, as a wheel that is steered about a
 * common centre or a roll that sinks by the area that has left it.
 *
 * The compiled model publishes a `table` over the range of the leader, which misses the
 * formula by `within` at most. The leader is a joint with a range, or a channel of the rig
 * with one. A formula that has no value somewhere in that range is told, and the follower
 * then moves by itself. At a rest of 0 it gives 0, as every coupling of joints does.
 *
 * @example
 *   // A roll of radius 0.04 m on a core of 0.02 m sinks by the share that is wound off.
 *   const coupling: IAutoMovieModelCouplingFormula = {
 *     type: "formula",
 *     id: "sinking",
 *     leader: { of: "unwound" },
 *     follower: { of: "settle" },
 *     value: { type: "winding", fullRadius: 0.04, coreRadius: 0.02, retained: 0, unit: "m" },
 *   };
 */
export interface IAutoMovieModelCouplingFormula {
  /** The variant. */
  readonly type: "formula";

  /** Id among the couplings. */
  readonly id: string;

  /** The joint or the channel that leads. */
  readonly leader: IAutoMovieRigCoordinate;

  /** The coordinate that follows. */
  readonly follower: IAutoMovieRigCoordinate;

  /** The value of the follower in its unit. */
  readonly value: IAutoMovieModelCouplingFormula.ITerm | IAutoMovieModelCouplingFormula.IWinding;

  /**
   * How far the table may lie from the formula, in the unit of the follower. Absent, it is a
   * five-thousandth of the farthest that the follower goes.
   *
   * @exclusiveMinimum 0
   */
  readonly within?: number;

  /** As `IAutoMovieRigCouplingTable.holds`. */
  readonly holds?: true;
}
export namespace IAutoMovieModelCouplingFormula {
  /**
   * A number, the value of the leader in its unit, or what follows from them.
   *
   * `"copy"` is the number of the copy that states the coupling in a repeat, from 0. Outside
   * a repeat it is 0. So the ribs of a fan open by `{ type: "*", left: "leader", right:
   * { type: "/", left: "copy", right: 20 } }`.
   */
  export type ITerm = number | "leader" | "copy" | IArithmetic | IFunction;

  /**
   * Loss of radius as a share of the initial annular area leaves. The leader
   * runs from 0 (full) to 1 (all requested). The inner radius stays fixed.
   * Stop once the remaining radial depth reaches the retained fraction.
   */
  export interface IWinding {
    readonly type: "winding";

    /** Initial outside radius in metres, strictly greater than `coreRadius`. */
    readonly fullRadius: number;

    /** Positive inside radius in metres. */
    readonly coreRadius: number;

    /** Minimum radial depth as a fraction of the initial depth, in [0, 1). */
    readonly retained: number;

    /** Lost radius in metres or as a fraction of `fullRadius`. */
    readonly unit: "m" | "share";
  }

  /** Two terms put together. They are read as plain numbers, without their units. */
  export interface IArithmetic {
    /** A continuous table cannot represent the jump of a strict comparison. */
    readonly type: Exclude<IAutoMovieModelDeclaration.IArithmetic<string>["operator"], ">">;

    /** The first one. */
    readonly left: ITerm;

    /** The second one. */
    readonly right: ITerm;
  }

  /** A function of one term. `sin`, `cos` and `tan` read degrees, and their inverses give them. */
  export interface IFunction {
    /** A continuous table cannot represent the jumps at integer boundaries. */
    readonly type: Exclude<IAutoMovieModelDeclaration.IFunction<string>["function"], "floor">;

    /** What it reads. */
    readonly of: ITerm;
  }
}
