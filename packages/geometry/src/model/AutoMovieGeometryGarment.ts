import type { IAutoMovieCompilerRegistry } from "@automovie/interface";

import { installCut } from "../internal/garment-cut/installCut";

/** Flat garment construction shared with the dressing compiler. */
export namespace AutoMovieGeometryGarment {
  /** Register the cut once per database and return its request-scoped call. */
  export function install(registry: IAutoMovieCompilerRegistry): ReturnType<typeof installCut> {
    return installCut(registry);
  }
}
