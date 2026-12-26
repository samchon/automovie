import type { IAutoMovieGarmentTopology } from "@automovie/interface";

import { garmentLineKey } from "./garmentLineKey";

/** Carry a site through one midpoint split of the material chart. */
export function refineGarmentSites(
  sites: readonly IAutoMovieGarmentTopology.ISite[],
  middles: ReadonlyMap<string, number>,
  across: ReadonlyMap<string, readonly number[]>,
): IAutoMovieGarmentTopology.ISite[] {
  function split(
    { particles: [a, b, c], weights: [x, y, z], along: [u, v] }: IAutoMovieGarmentTopology.IFacePlace,
  ): IAutoMovieGarmentTopology.IFacePlace {
    if (!across.get(garmentLineKey(a, b))?.includes(c))
      throw new RangeError("The attachment triangle is absent from the sewn cloth.");
    const ab: number = middles.get(garmentLineKey(a, b))!;
    const bc: number = middles.get(garmentLineKey(b, c))!;
    const ca: number = middles.get(garmentLineKey(c, a))!;
    // On a shared line the first child in drawing order owns the frame.
    const along: [number, number] = [2 * u, 2 * v];
    if (x >= 0.5)
      return { particles: [a, ab, ca], weights: [2 * x - 1, 2 * y, 2 * z], along };
    if (y >= 0.5)
      return { particles: [ab, b, bc], weights: [2 * x, 2 * y - 1, 2 * z], along };
    if (z >= 0.5)
      return { particles: [ca, bc, c], weights: [2 * x, 2 * y, 2 * z - 1], along };
    // In the middle child, the edges from AB are AC/2 and (AC - AB)/2.
    return {
      particles: [ab, bc, ca],
      weights: [1 - 2 * z, 1 - 2 * x, 1 - 2 * y],
      along: [2 * (u + v), -2 * u],
    };
  }
  return sites.map((site) => {
    if (site.type === "face")
      return {
        ...site,
        ...split(site),
        ...(site.stops && {
          stops: site.stops.map((stop) => ({ closure: stop.closure, ...split(stop) })),
        }),
      };
    const particles: number[] = [];
    // A corner across a piece also stands across both halves of it.
    const beside: (number | null)[] = [];
    for (const [i, point] of site.particles.entries()) {
      const next: number = site.particles[(i + 1) % site.particles.length]!;
      const edge: string = garmentLineKey(point, next);
      // A partial opening closes by a chord, which has no rim to subdivide.
      const own: readonly number[] = across.get(edge)?.length === 1 ? [point, middles.get(edge)!] : [point];
      particles.push(...own);
      if (site.beside) beside.push(...own.map(() => site.beside![i]!));
    }
    return { ...site, particles, ...(site.beside && { beside }) };
  });
}
