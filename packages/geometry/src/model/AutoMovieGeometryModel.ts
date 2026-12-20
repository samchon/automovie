import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { installModel } from "../internal/model-runtime/installModel";

/** Model compilation and immutable pose readers for one compiler registry. */
export namespace AutoMovieGeometryModel {
  /** Share the installed Human service without importing its implementation. */
  export function install(
    registry: IAutoMovieCompilerRegistry, human: Parameters<typeof installModel>[1],
  ): ReturnType<typeof installModel> {
    return installModel(registry, human);
  }
}
