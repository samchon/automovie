import type { IAutoMovieCompiledContractRealization } from "./IAutoMovieCompiledContractRealization";
import type { IAutoMovieCompiledDefinedShot } from "./IAutoMovieCompiledDefinedShot";
import type { IAutoMovieShotPhysicsAdvice } from "./IAutoMovieShotPhysicsAdvice";
import type { IAutoMovieShotSourceOutput } from "./IAutoMovieShotSourceOutput";

/** The `success: true` variant of `IAutoMovieCompiledDefinedShot`. */
export interface IAutoMovieCompiledDefinedShotSuccess {
  /** Every phase passed. */
  success: true;

  /**
   * Compiler-ready source: the staged scene, the performed motions, the
   * assembled shot, and a deep clone of the program's event samples.
   */
  source: IAutoMovieShotSourceOutput;

  /** Beat state sampled at the compiled shot's two boundaries. */
  continuity: IAutoMovieCompiledDefinedShot.ISuccessContinuity;

  /**
   * Contract outcomes measured independently from the compiled scene, motions
   * and camera against the registered shot contract.
   */
  realization: IAutoMovieCompiledContractRealization;

  /**
   * Deep clone of the runtime's physics advice after validation: each
   * engine-proposed collision response with the author's decision, kept as a
   * record and never applied to motion by the compiler. Empty when the
   * runtime supplied none.
   */
  advice: readonly IAutoMovieShotPhysicsAdvice[];
}
