import type { IAutoMoviePartAssembly } from "@automovie/interface";

import { declareTabletopSocialPropsPart } from "../../internal/templates/tabletopsocialprops/declareTabletopSocialPropsPart";
import type { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

/** A single card with its own corner, margin and fan pivots. */
export namespace AutoMovieArchetypeTabletopCard {
  /** Declare the part at its own origin. */
  export function part(params: AutoMovieArchetypeTabletopSocialProps.ISingleCardPartParams): IAutoMoviePartAssembly {
    return declareTabletopSocialPropsPart(params);
  }
}
