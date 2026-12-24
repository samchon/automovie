import type { IWrenchCone } from "./IWrenchCone";

/** What the contacts of a piece have to give at one of its control numbers. */
export interface IHeldControl {
  readonly group: number;
  readonly piece: number;

  /** Number of the control, from 0 at the begin to the degree at the end. */
  readonly control: number;

  /** What they can give, or `null` beside a flight. */
  readonly cone: IWrenchCone | null;

  /** The six parts of a wrench, in the units of the cone. */
  readonly parts: readonly IHeldControl.ISum[];

  /** Upward force of all contacts, those with a force of their own too, in the unit of force. */
  readonly upward: IHeldControl.ISum;
}
export namespace IHeldControl {
  /** A sum over unknown numbers. */
  export interface ISum {
    readonly on: readonly (readonly [unknown: number, factor: number])[];
    readonly fixed: number;
  }
}
