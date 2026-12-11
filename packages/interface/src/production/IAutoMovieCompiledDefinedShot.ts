import type { IAutoMovieBeatEndState } from "../harness/IAutoMovieBeatEndState";
import type { IAutoMovieResult } from "../core/IAutoMovieResult";
import type { IAutoMovieAuthoringDiagnostic } from "../errors/IAutoMovieAuthoringDiagnostic";
import type { IAutoMovieCompiledContractRealization } from "./IAutoMovieCompiledContractRealization";
import type { IAutoMovieShotPhysicsAdvice } from "./IAutoMovieShotPhysicsAdvice";
import type { IAutoMovieShotSourceOutput } from "./IAutoMovieShotSourceOutput";

/**
 * The registered shot's artifacts or errors from the first unsuccessful phase.
 *
 * Each phase depends on the artifacts produced by the preceding phases.
 */
export type IAutoMovieCompiledDefinedShot =
  | IAutoMovieResult.ISuccess<IAutoMovieCompiledDefinedShot.IData, IAutoMovieAuthoringDiagnostic>
  | IAutoMovieResult.IFailure<null, IAutoMovieAuthoringDiagnostic>;

export namespace IAutoMovieCompiledDefinedShot {
  /** Independently checked shot output and its boundary state. */
  export interface IData {
    /** Staged scene, performed shot and motion, and cloned source event samples. */
    source: IAutoMovieShotSourceOutput;

    /** Opening and closing beat state. */
    continuity: IContinuity;

    /** Measured outcomes against the registered shot contract. */
    realization: IAutoMovieCompiledContractRealization;

    /** The runtime's physics proposals and author decisions, cloned and unapplied. */
    advice: readonly IAutoMovieShotPhysicsAdvice[];
  }

  /** Continuity passed to and from the compiled shot. */
  export interface IContinuity {
    /** Shot-local time zero after resuming any previous beat. */
    opening: IAutoMovieBeatEndState;

    /** State at the exclusive end, available to the following beat. */
    closing: IAutoMovieBeatEndState;
  }
}
