import type {
  IAutoMovieHumanTrunkSectionFamily,
  IAutoMovieHumanTrunkViews,
} from "@automovie/interface";

import { humanTrunkSectionFamilyAt } from "./humanTrunkSectionFamilyAt";

/** Retain each original site, sharing only an exactly equal native box/fullness input from this caller's previous trial. */
export function humanTrunkSectionFamilyDefine(
  views: IAutoMovieHumanTrunkViews,
  previous?: ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane>,
): ReadonlyMap<string, IAutoMovieHumanTrunkSectionFamily.IPlane> {
  const planes: Map<string, IAutoMovieHumanTrunkSectionFamily.IPlane> =
    new Map();
  for (const site of views.sites) {
    if (planes.has(site.site))
      throw new Error(
        `Trunk section family repeats the named plane ${site.site}`,
      );
    planes.set(
      site.site,
      humanTrunkSectionFamilyAt(site, previous?.get(site.site)),
    );
  }
  return planes;
}
