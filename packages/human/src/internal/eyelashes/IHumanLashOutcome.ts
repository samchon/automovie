import type { IHumanLashDiagnostic } from "./IHumanLashDiagnostic";
import type { IHumanLashSet } from "./IHumanLashSet";

/** Both sides' lashes for one authored pair, left before right. */
export type IHumanLashOutcome = IHumanLashOutcome.ISuccess | IHumanLashOutcome.IFailure;
export namespace IHumanLashOutcome {
  /** Every side with a positive length has lashes. */
  export interface ISuccess {
    success: true;

    /** The generated sides; a side of length zero has none. */
    value: IHumanLashSet[];
  }

  /** At least one side is changed, left out or lies in the skin; every side that can be is still generated. */
  export interface IFailure {
    success: false;

    /** The sides that were generated. */
    value: IHumanLashSet[];

    /**
     * Every fault: the left side's then the right's, each its input before
     * its margins and its upper lid before its lower lid.
     */
    diagnostics: IHumanLashDiagnostic[];
  }
}
