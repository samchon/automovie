import type { IHeldPiece } from "./IHeldPiece";
import type { ILevelGroup } from "./ILevelGroup";
import type { IMassSize } from "./IMassSize";

/**
 * Groups that hold each other, with the place of each of their unknown numbers.
 *
 * Forces and moments are polynomials over a cell and are told by `degree + 1` control
 * numbers.
 */
export interface IHeldModel {
  readonly groups: readonly IHeldModel.IGroup[];
  readonly size: IMassSize;
  readonly degree: number;

  /** Mass of all groups, kilograms. */
  readonly mass: number;

  /** Size of each unknown. */
  readonly units: readonly number[];

  readonly holds: readonly IHeldModel.IForce[];
}
export namespace IHeldModel {
  export interface IGroup {
    readonly level: ILevelGroup;

    /** Unit of the forces on it, newtons. */
    readonly force: number;

    readonly pieces: readonly IHeldPiece[];

    /**
     * Unknown of the place along x at the begin of each piece and at the end. Speed along x,
     * place along z and speed along z follow it.
     */
    readonly knots: readonly number[];

    /**
     * Unknowns of the acceleration of each piece, along x at its begin and at its end and
     * along z at both, or `null` in a flight.
     */
    readonly pushes: readonly (readonly [number, number, number, number] | null)[];

    /** Contacts whose force is an unknown of its own. */
    readonly limited: readonly IContact[];
  }

  /** The force of a hold over one cell. */
  export interface IForce {
    /** Index of the hold in the call. */
    readonly number: number;
    readonly cell: number;

    /** Newtons, or `null` without a limit. */
    readonly most: number | null;

    /** Unknown of the x of each control number. Those of y and z follow it. */
    readonly force: readonly number[];
    readonly moment: readonly number[] | null;

    /** Whether it is 0 at the begin and at the end of the cell. */
    readonly fades: readonly [begin: boolean, end: boolean];
  }

  /** The forces of a limited contact over one piece. */
  export interface IContact {
    readonly piece: number;

    /** Its index in the phase. */
    readonly contact: number;

    /** For each corner the unknown of the x of each control number. */
    readonly corners: readonly (readonly number[])[];

    /**
     * For each corner the unknown of its part of a limited pull at each control number, or
     * `null` where no corners share one.
     */
    readonly parts: readonly (readonly number[])[] | null;
  }
}
