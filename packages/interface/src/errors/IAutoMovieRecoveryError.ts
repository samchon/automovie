import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";

/** A refusal, interruption or incomplete measurement reported by recovery. */
export type IAutoMovieRecoveryError = IAutoMovieErrorBase<
  "recovery",
  | "coverage"
  | "refused"
  | "failed"
  | "cancelled"
  | "conic-fit"
  | "chart-transport"
  | "saved-section-binding"
  | "boundary-network-refused"
  | "chart-fit-refused"
> | IAutoMovieRecoveryError.IFeasibleCapacity;

/** Structured findings from bounded recovery operations. */
export namespace IAutoMovieRecoveryError {
  /** Resource ceiling that prevented admission of a feasible camera fit. */
  export interface IFeasibleCapacity
    extends IAutoMovieErrorBase<"recovery", "feasible-capacity"> {
    /** Measured demand and declared capacity for the same resource. */
    readonly value: IFeasibleCapacityValue;
  }

  /** Quantities compared before allocating feasible-fit resources. */
  export interface IFeasibleCapacityValue {
    /** Resource being measured. */
    readonly resource: "resident" | "direction-entries" | "direction-work";

    /** Demand in entries or units of numerical work. */
    readonly required: number;

    /** Available capacity in the same units as the demand. */
    readonly limit: number;
  }
}
