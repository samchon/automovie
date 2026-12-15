import type {
  IAutoMovieHumanFootSource,
  IAutoMovieHumanSiteControls,
} from "@automovie/interface";

import { humanLegRegionFromControls } from "../../internal/leg/leg-region/humanLegRegionFromControls";

/** Build a bounded Human leg-region reader from controls. */
export namespace AutoMovieHumanLegRegion {
  /** Bounded ankle-region contact capability directly from shared local controls, without a complete leg. */
  export function fromControls(
    prepared: IAutoMovieHumanSiteControls.IOutput,
  ): IAutoMovieHumanFootSource.IRegion {
    return humanLegRegionFromControls(prepared);
  }
}
