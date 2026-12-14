import type { IAutoMovieSite } from "@automovie/interface";

export function admitSites<Link extends string, Site extends string>(
  sites: readonly IAutoMovieSite<Link, Site>[],
  links: ReadonlyMap<Link, number>,
): IAutoMovieSite<Link, Site>[] {
  const ids: Set<Site> = new Set();
  for (const site of sites) {
    if (!links.has(site.link))
      throw new RangeError(`Site ${site.id} names no link ${site.link}`);
    if (ids.has(site.id)) throw new RangeError(`Site ${site.id} repeats`);
    if (site.affordance.id !== site.id)
      throw new RangeError(
        `Site ${site.id} carries affordance ${site.affordance.id}`,
      );
    ids.add(site.id);
  }
  // Copies keep the prepared entity independent of later edits.
  return sites.map(
    (site: IAutoMovieSite<Link, Site>): IAutoMovieSite<Link, Site> => ({
      ...site,
      affordance: {
        ...site.affordance,
        frame: {
          translation: { ...site.affordance.frame.translation },
          rotation: { ...site.affordance.frame.rotation },
          scale: { ...site.affordance.frame.scale },
        },
      },
    }),
  );
}
