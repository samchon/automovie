import type { IAutoMovieRigCouplingSum } from "../../rig/IAutoMovieRigCouplingSum";
import type { IAutoMovieRigCouplingTable } from "../../rig/IAutoMovieRigCouplingTable";
import type { IAutoMovieRigCouplingTie } from "../../rig/IAutoMovieRigCouplingTie";

/**
 * A joint of one thing in a place that follows joints of others there, such as a landing
 * door that opens with the door of the lift, a gate that falls as its counterweight rises,
 * or the pointer over a lift that shows its floor.
 *
 * It has the forms that a rig states between its own coordinates and always binds. Of a
 * `sum`, whose range is 0, the first term is the follower and states no table. It holds for
 * every state of the place, while the values that the place declares for its rest have to
 * fit it. A table needs no rows over the whole range of its leader: beyond the outer ones
 * the follower stays.
 */
export type IAutoMovieEnvironmentCoupling =
  | IAutoMovieEnvironmentCoupling.ISum
  | IAutoMovieEnvironmentCoupling.ITable;
export namespace IAutoMovieEnvironmentCoupling {
  /** A follower and leader with explicit rows in their own coordinate units. */
  export type ITable = Omit<
    IAutoMovieRigCouplingTable<IJoint>,
    "id" | "repeats" | "closed" | keyof IAutoMovieRigCouplingTie
  >;

  /** A sum with every window expressed as numeric rows, or a direct table. */
  export type IResolved =
    | Omit<IAutoMovieRigCouplingSum<IJoint>, "id" | keyof IAutoMovieRigCouplingTie>
    | ITable;

  /** The first term follows the others and has no table. */
  export interface ISum extends Omit<
    IAutoMovieRigCouplingSum<IJoint>,
    "id" | "terms" | keyof IAutoMovieRigCouplingTie
  > {
    /** @minItems 1 */
    readonly terms: readonly ITerm[];
  }

  /** One term of the sum. A profile replaces the coordinate's value before multiplication. */
  export interface ITerm extends Omit<IAutoMovieRigCouplingSum.ITerm<IJoint>, "table"> {
    /** Explicit rows or a symmetric window. Omit to read the coordinate itself. */
    readonly table?: IRows | IWindow;
  }

  /** A profile stated by its samples alone. */
  export interface IRows extends IAutoMovieRigCouplingSum.ITable {
    readonly halfWidth?: never;
    readonly plateau?: never;
  }

  /**
   * A symmetric gain centred on zero. The gain is one across the plateau,
   * falls linearly to zero at either edge and stays zero beyond it.
   * A window takes neither explicit rows nor a repeat.
   */
  export interface IWindow {
    /**
     * Distance from zero to either edge in the coordinate's own unit.
     *
     * @exclusiveMinimum 0
     */
    readonly halfWidth: number;

    /**
     * Fraction of the full width over which the gain stays one.
     *
     * @exclusiveMinimum 0
     * @exclusiveMaximum 1
     */
    readonly plateau: number;

    readonly rows?: never;
    readonly repeats?: never;
  }

  /** A joint of a placed thing, or the way of a car. */
  export interface IJoint {
    /**
     * The path of the placement, such as entry, storey and opening of a door. It starts at the
     * entry where the place states the coupling, and below it where its content does.
     *
     * The path of a carrier means the ways of its cars along the whole way, in metres as the
     * carrier counts them. The one of its stop means their ways past that stop, 0 there. On a
     * closed way both run from its start to its end.
     */
    readonly thing: readonly string[];

    /** The joint of its model, or the id of the car. */
    readonly joint: string;
  }
}
