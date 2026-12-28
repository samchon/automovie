import type {
  IAutoMovieModelAnchor,
  IAutoMovieModelSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import { followPlaces } from "./followPlaces";

/** Let the sites on a part that changes its shape go along, by the places that its rows state. */
export function makeFormedSites(making: IJointMaking): void {
  const { input, layout, issues, riders, add } = making;
  const formings = input.formings;
  if (!formings || formings.length === 0) return;
  const siteById: Map<string, IAutoMovieModelSite> = new Map();
  for (const one of input.sites)
    if (!siteById.has(one.id)) siteById.set(one.id, one);
  for (const forming of formings) {
    const path: IMadeJoint["path"] = layout.path(forming);
    const own: number = forming.rows.findIndex(({ shape }) => !shape);
    const rowSites: readonly ReadonlyMap<string, IAutoMovieModelAnchor>[] =
      forming.rows.map(({ sites = [] }) => {
        const bySite: Map<string, IAutoMovieModelAnchor> = new Map();
        for (const one of sites)
          if (!bySite.has(one.site)) bySite.set(one.site, one.at);
        return bySite;
      });
    const movedIds: Set<string> = new Set();
    for (const bySite of rowSites)
      for (const id of bySite.keys()) movedIds.add(id);
    for (const id of movedIds) {
      const site: IAutoMovieModelSite | undefined = siteById.get(id);
      if (!site || riders.has(id)) {
        issues.tell(
          "model.assembly",
          "reference",
          [...path, "rows"],
          site
            ? "Two declarations move this site."
            : "The model has no site of this name.",
          id,
        );
        continue;
      }
      issues.attempt("model.assembly", [...path, "rows"], () => {
        const rest: IAutoMovieTransform = layout.anchor(site.at);
        const joints: readonly IMadeJoint[] = followPlaces(
          {
            id: `${forming.id}-${id}`,
            parent: () => site.rides ?? making.carrier(site.at),
            by: forming.by,
            path,
          },
          forming.rows.map(({ at }, i) => {
            const place = i === own ? undefined : rowSites[i]!.get(id);
            return {
              leader: at,
              frame: place
                ? { ...rest, translation: layout.anchor(place).translation }
                : rest,
            };
          }),
          own,
          () => undefined,
        );
        const last: string | undefined = joints.at(-1)?.id;
        if (last !== undefined && add(joints, path)) riders.set(id, last);
      });
    }
  }
}
