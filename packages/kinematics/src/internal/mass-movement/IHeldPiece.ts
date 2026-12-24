import type { ILevelHold } from "./ILevelHold";
import type { ILevelPolynomials } from "./ILevelPolynomials";
import type { IMassSpan } from "./IMassSpan";

/** A group over one cell of the time that all groups share. */
export interface IHeldPiece extends IMassSpan {
  /** Number of the cell. */
  readonly cell: number;

  /** Whether it belongs to the rest that is added behind a free end. */
  readonly rest: boolean;

  /** Holds that act on the group in it. */
  readonly holds: readonly ILevelHold[];

  /** Whether anything bears the mass. */
  readonly bears: boolean;

  /** The point that moments are told about, which goes with what bears, metres. */
  readonly about: ILevelPolynomials;

  /** Whether something that bears moves against that point or turns. */
  readonly moving: boolean;

  /** What bears at its begin and at its end. */
  readonly sides: readonly [begin: IHeldPiece.ISide, end: IHeldPiece.ISide];
}
export namespace IHeldPiece {
  /** What bears at one end of a piece. */
  export interface ISide {
    /** Indexes of the contacts of the phase that may bear there. */
    readonly contacts: readonly number[];

    /** Whether a flight lies beyond it, so that no contact bears at that second. */
    readonly free: boolean;

    /** Whether the force goes on over it. */
    readonly joined: boolean;

    /** Whether the same phase goes on beyond it. */
    readonly inside: boolean;

    /** Whether a contact begins or ends to slide there, so that the force jumps. */
    readonly slips: boolean;
  }
}
