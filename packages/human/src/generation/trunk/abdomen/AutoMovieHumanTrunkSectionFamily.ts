import type {
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { humanTrunkSectionFamilyAt } from "../../../internal/trunk/trunk-section-family/humanTrunkSectionFamilyAt";
import { humanTrunkSectionFamilyDefine } from "../../../internal/trunk/trunk-section-family/humanTrunkSectionFamilyDefine";

/** Common world-Y section definitions, authored before the trunk and its differently oriented attached originals. */
export namespace AutoMovieHumanTrunkSectionFamily {
  /** Retain each original site, sharing only an exactly equal native box/fullness input from this caller's previous trial. */
  export function define(
    views: IAutoMovieHumanTrunkViews,
    previous?: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane>,
  ): ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane> {
    return humanTrunkSectionFamilyDefine(views, previous);
  }

  /** A moved plane keeps its new frame; only identical local box/fullness data may share a scalar solve or its original failure. */
  export function at(
    site: IAutoMovieHumanTrunkViews.ISite,
    previous?: IAutoMovieHumanTrunkSectionFamily.IPlane,
  ): IAutoMovieHumanTrunkSectionFamily.IPlane {
    return humanTrunkSectionFamilyAt(site, previous);
  }
}
