import type { IAutoMovieHumanTrunkSectionFamily, IAutoMovieHumanTrunkViews } from "@automovie/interface";

import { at } from "./at";

export function define(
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
    planes.set(site.site, at(site, previous?.get(site.site)));
  }
  return planes;
}
