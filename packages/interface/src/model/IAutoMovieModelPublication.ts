import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/**
 * Immutable result of one compilation. Subsequent product and preparation
 * calls use this retained model even if its id also names a submitted model.
 * Reject a foreign publication instead of resolving its id again.
 */
export interface IAutoMovieModelPublication {
  /** Content identity of the compiled snapshot, including supplied assets. */
  readonly key: string;

  /** Rest model with publication labels and dimension provenance. */
  readonly model: IAutoMovieCompiledModel;
}
