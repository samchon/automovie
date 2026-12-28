import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { installEnvironment } from "../internal/environment-runtime/installEnvironment";

/** Spatial compilation and retained environment queries. */
export namespace AutoMovieGeometryEnvironment {
  /** Install the environment family in the owning compiler's registry. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
    resolveSpace?: Parameters<typeof installEnvironment>[1],
    resolvePartUse?: Parameters<typeof installEnvironment>[2],
  ): ReturnType<typeof installEnvironment> {
    return installEnvironment(registry, resolveSpace, resolvePartUse);
  }
}
