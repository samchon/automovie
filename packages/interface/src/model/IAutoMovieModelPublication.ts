import type { IAutoMovieCompiledModel } from "./IAutoMovieCompiledModel";

/**
 * Keep one compiled model across edits.
 *
 * Product and preparation requests use this snapshot even if the id was
 * reused. A publication from another compiler refuses.
 */
export interface IAutoMovieModelPublication {
  /** Content identity of the compiled snapshot, including supplied assets. */
  readonly key: string;

  /**
   * Detached rest data.
   *
   * Modifying a mesh never changes the compiler's retained copy.
   */
  readonly model: IAutoMovieModelPublication.IRest;
}

export namespace IAutoMovieModelPublication {
  export interface IRest extends Omit<
    Readonly<IAutoMovieCompiledModel>,
    "parts"
  > {
    readonly parts: readonly Readonly<IAutoMovieCompiledModel["parts"][number]>[];
  }
}
