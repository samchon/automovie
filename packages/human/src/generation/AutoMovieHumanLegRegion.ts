import type {
  IAutoMovieHumanFootSource,
  IAutoMovieHumanSiteControls,
} from "@automovie/interface";

import * as implementation from "../internal/leg/humanLegRegion";

/** Build a bounded Human leg-region reader from controls. */
export namespace AutoMovieHumanLegRegion {
  /** Bounded ankle-region contact capability directly from shared local controls, without a complete leg. */
  export function fromControls(
    prepared: IAutoMovieHumanSiteControls.IOutput,
  ): IAutoMovieHumanFootSource.IRegion {
    return implementation.fromControls(prepared);
  }
}
