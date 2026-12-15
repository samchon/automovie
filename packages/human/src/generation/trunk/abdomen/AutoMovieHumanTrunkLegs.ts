import type {
  IAutoMovieHumanSourceDefinition,
  IAutoMovieHumanTrunkLegs,
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkTape,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { humanTrunkLegsPair } from "../../../internal/trunk/trunk-legs/humanTrunkLegsPair";
import { humanTrunkLegsTrial } from "../../../internal/trunk/trunk-legs/humanTrunkLegsTrial";

/** Couple the unmeasured proximal legs to each actual trial/final trunk original before reading their common-plane tape cuts. */
export namespace AutoMovieHumanTrunkLegs {
  /** Bind both legs to the actual parent object; the regional factory owns retention and the unchanged measured distal spans. */
  export function pair(
    input: IAutoMovieHumanTrunkLegs.IInput,
    parent: IAutoMovieHumanSourceDefinition,
  ): IAutoMovieHumanTrunkLegs.IInput["legs"] {
    return humanTrunkLegsPair(input, parent);
  }

  /** One shoulder trial prepares its actual whole trunk source and the legs that consume it. No raw loft, public-width clamp or alternate hip section supplies the cuts. */
  export function trial(
    input: IAutoMovieHumanTrunkLegs.IInput,
    site: IAutoMovieHumanTrunkViews.ISite,
    shoulder: number,
    sections: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane>,
  ): NonNullable<IAutoMovieHumanTrunkTape.IInput["parents"]> {
    return humanTrunkLegsTrial(input, site, shoulder, sections);
  }
}
