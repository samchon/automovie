import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { installEnvironment } from "../internal/environment-runtime/installEnvironment";

/** Spatial compilation and retained environment queries. */
export namespace AutoMovieGeometryEnvironment {
  /** Install the environment family in the owning compiler's registry. */
  export function install(
    registry: IAutoMovieCompilerRegistry,
  ): ReturnType<typeof installEnvironment> {
    return installEnvironment(registry);
  }
}
