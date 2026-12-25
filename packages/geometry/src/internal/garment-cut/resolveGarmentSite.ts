import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Pick the active place of a site for the closures that are shut.
 *
 * Where a face site lists `stops`, the last stop whose closure is shut takes the place of
 * its base place. Without a shut stop, or on a mouth site, the site stays as it was cut.
 */
export function resolveGarmentSite(
  site: IAutoMovieGarmentTopology.ISite,
  fastened?: readonly string[],
): IAutoMovieGarmentTopology.ISite {
  if (site.type !== "face" || !site.stops?.length || !fastened?.length)
    return site;
  const shut: ReadonlySet<string> = new Set(fastened);
  for (let i: number = site.stops.length - 1; i >= 0; --i) {
    const stop: IAutoMovieGarmentTopology.IFaceStop = site.stops[i]!;
    if (shut.has(stop.closure))
      return {
        ...site,
        particles: stop.particles,
        weights: stop.weights,
        along: stop.along,
      };
  }
  return site;
}
