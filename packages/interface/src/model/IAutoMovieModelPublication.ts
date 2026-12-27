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
   * Parts and publications share their meshes, so a mesh is frozen. Copy one to
   * change it. Only a mesh with a typed array is a copy of its own.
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
