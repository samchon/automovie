import type { IAutoMovieHumanSiteConstraints } from "@automovie/interface";

import * as implementation from "../internal/calibration/humanSiteConstraints";

/** Call-owned independent site constraints, shared before adjoining scalar laws are published. */
export namespace AutoMovieHumanSiteConstraints {
  /** Prepare an invocation-local owner bounded by the actual named measurement sites. */
  export function create(): IAutoMovieHumanSiteConstraints.IOwner {
    return implementation.create();
  }
}
