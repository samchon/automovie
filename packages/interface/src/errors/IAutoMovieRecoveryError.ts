import type { AutoMovieRecoverySceneWorkKind } from "../recovery/reconstruction/AutoMovieRecoverySceneWorkKind";
import type { AutoMovieSolverTermination } from "./AutoMovieSolverTermination";
import type { IAutoMovieErrorBase } from "./IAutoMovieErrorBase";
import type { IAutoMovieGeometryError } from "./IAutoMovieGeometryError";

/** A refusal, interruption or incomplete measurement reported by recovery. */
export type IAutoMovieRecoveryError =
  | IAutoMovieRecoveryError.IAdmission
  | IAutoMovieRecoveryError.ICameraBudget
  | IAutoMovieRecoveryError.IDiagnostic
  | IAutoMovieRecoveryError.IGeometry
  | IAutoMovieRecoveryError.ISceneBudget
  | IAutoMovieRecoveryError.IUndecided;

/** Recovery findings grouped by the data each one carries. */
export namespace IAutoMovieRecoveryError {
  /** Finding owned by the geometry operation that recovery used. */
  export interface IGeometry extends IAutoMovieErrorBase<
    "recovery",
    "geometry"
  > {
    /** Complete original geometry finding. */
    readonly source: IAutoMovieGeometryError;
  }

  /** Source address, policy or measured range that prevented recovery admission. */
  export interface IAdmission extends IAutoMovieErrorBase<
    "recovery",
    "admission"
  > {
    /** The offending address, supplied policy or observed physical measurement. */
    readonly value: unknown;
  }

  /** A camera operation exceeded the work or storage limit named by its path. */
  export interface ICameraBudget extends IAutoMovieErrorBase<
    "recovery",
    "camera-budget"
  > {
    /** Observed demand and its supplied ceiling, in the same units. */
    readonly value: ICameraBudgetValue;
  }

  /** Camera observations, comparisons or retained tracks at the first overrun. */
  export interface ICameraBudgetValue {
    /** Work or storage needed to proceed. */
    readonly required: number;

    /** Maximum admitted work or storage. */
    readonly limit: number;
  }

  /** A diagnostic whose source reports an explanation without measured resources. */
  export interface IDiagnostic extends IAutoMovieErrorBase<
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
  > {
    /** No separate measured datum accompanies the diagnostic. */
    readonly value: null;
  }

  /** A caller stopped recovery at a cooperative checkpoint. */
  export interface ICancelled extends IDiagnostic {
    readonly kind: "cancelled";
  }

  /** The caller or a total that the caller set ended a scene run. */
  export type IInterruption = ICancelled | ISceneBudget;

  /** A total of the whole scene run is spent. */
  export interface ISceneBudget extends IAutoMovieErrorBase<
    "recovery",
    "scene-budget"
  > {
    /** The spent total and what the next step needs of it. */
    readonly value: ISceneBudgetValue;
  }

  /** One count of a scene run against the caller's total. */
  export interface ISceneBudgetValue {
    /** What is counted. */
    readonly resource: AutoMovieRecoverySceneWorkKind;

    /** The count of the whole run with the step that was not taken. */
    readonly required: number;

    /** The caller's total for the whole run. */
    readonly limit: number;
  }

  /** A fit or refinement stopped without proving infeasibility. */
  export interface IUndecided extends IAutoMovieErrorBase<
    "recovery",
    "undecided"
  > {
    /** Stop cause and measured residual, bound or budget ceiling. */
    readonly value: IUndecidedValue;
  }

  /** Measured residual, bound or budget ceiling at an undecided recovery stop. */
  export interface IUndecidedValue {
    /** Typed stop cause (never "infeasible"). */
    readonly termination: Exclude<AutoMovieSolverTermination, "infeasible">;

    /** Measured residual at stop, when produced by a fit or refinement. */
    readonly residual?: number;

    /** Admitted residual tolerance or interval bound, in `unit`. */
    readonly bound?: number;

    /** Required work or count that exceeded `limit`, when budget-limited. */
    readonly required?: number;

    /** Declared budget ceiling, in `unit`. */
    readonly limit?: number;

    /** Unit of residual/bound/required/limit (e.g. "mm", "px", "pairs", "iterations"). */
    readonly unit?: string;
  }
}
