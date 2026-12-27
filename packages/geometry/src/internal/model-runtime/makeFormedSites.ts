import type {
  IAutoMovieModelSite,
  IAutoMovieTransform,
} from "@automovie/interface";

import type { IJointMaking } from "./IJointMaking";
import type { IMadeJoint } from "./IMadeJoint";
import { followPlaces } from "./followPlaces";

/** Let the sites on a part that changes its shape go along, by the places that its rows state. */
export function makeFormedSites(making: IJointMaking): void {
  const { input, layout, issues, riders, add } = making;
  for (const forming of input.formings ?? []) {
    const path: IMadeJoint["path"] = layout.path(forming);
    const own: number = forming.rows.findIndex(({ shape }) => !shape);
    for (
      const id of
      new Set(
        forming.rows.flatMap(({ sites = [] }) => sites.map(({ site }) => site)),
      )
    ) {
      const site: IAutoMovieModelSite | undefined = input.sites.find(
        (one) => one.id === id,
      );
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
          forming.rows.map(({ at, sites = [] }, i) => {
            const place = i === own
              ? undefined
              : sites.find((one) => one.site === id)?.at;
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
