import type { IAutoMovieGarmentTopology } from "@automovie/interface";

/**
 * Pick the active place of a site for the closures that are shut.
 *
 * Where a face site lists `stops`, the last stop whose closure is shut takes the place of
 * its base place. Without a shut stop, or on a mouth site, the site stays as it was cut.
 */
export function resolveGarmentSite(
  site: IAutoMovieGarmentTopology.ISite,
  fastened?: readonly string[] | ReadonlySet<string>,
): IAutoMovieGarmentTopology.ISite {
  if (site.type !== "face" || !site.stops?.length || !fastened) return site;
  if ("has" in fastened ? !fastened.size : !fastened.length) return site;
  const shut = "has" in fastened || site.stops.length === 1 ? fastened : new Set(fastened);
  for (let i: number = site.stops.length - 1; i >= 0; --i) {
    const stop: IAutoMovieGarmentTopology.IFaceStop = site.stops[i]!;
    if ("has" in shut ? shut.has(stop.closure) : shut.includes(stop.closure))
      return {
        ...site,
        particles: stop.particles,
        weights: stop.weights,
        along: stop.along,
      };
  }
  return site;
}
