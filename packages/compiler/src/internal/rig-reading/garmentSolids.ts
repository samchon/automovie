import { AutoMovieGeometryGarment } from "@automovie/geometry";
import type {
  IAutoMovieGarmentCut,
  IAutoMovieRigLooseMatter,
  IAutoMovieRigSite,
} from "@automovie/interface";

/**
 * Lay the solids of a garment on the points of its sites, and give each such site the
 * surface of its solid, so that what takes the site takes the solid.
 *
 * Where several solids share a site, its surface is that of the first. The forms of one solid
 * weigh together, so the first of them has the mass.
 *
 * @param sites The sites of the garment as `garmentSites` puts them. A solid without its site is
 *   left out with it.
 */
export function garmentSolids(
  layer: string,
  solids: readonly IAutoMovieGarmentCut.ISolid[],
  sites: readonly IAutoMovieRigSite[],
): {
  readonly carries: readonly IAutoMovieRigLooseMatter.ICarried[];
  readonly sites: readonly IAutoMovieRigSite[];
} {
  const hosts: Map<string, IAutoMovieRigSite> = new Map(
    sites.map((site) => [site.id, site]),
  );
  const taken: Set<string> = new Set();
  const carries: IAutoMovieRigLooseMatter.ICarried[] = [];
  for (const solid of solids) {
    const id: string = `${layer}/${solid.site}`;
    const host: IAutoMovieRigSite | undefined = hosts.get(id);
    if (host?.on.type !== "loose") continue;
    const { points } = host.on;
    for (const form of solid.forms.keys())
      carries.push({
        part: AutoMovieGeometryGarment.namePart(layer, solid.id, form),
        points,
        ...(form === 0 && solid.mass > 0 ? { mass: solid.mass } : {}),
        reach: solid.radius,
      });
    if (taken.has(id)) continue;
    taken.add(id);
    hosts.set(id, {
      ...host,
      surface: {
        type: "line",
        points: solid.line,
        closed: false,
        radius: solid.radius,
      },
    });
  }
  return { carries, sites: [...hosts.values()] };
}
