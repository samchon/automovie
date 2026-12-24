import type { IAutoMovieResolvedRig } from "@automovie/interface";

import type { IRigLayout } from "./IRigLayout";
import { numberRigNames } from "./numberRigNames";
import { openReport } from "./openReport";

/** Number the names of an admitted rig again, for whoever reads names in it. */
export function layoutRig(resolved: IAutoMovieResolvedRig): IRigLayout {
  const { rig, links, coordinates } = resolved;
  const places: Map<string, number> = new Map(
    links.map(({ id }, link: number): [string, number] => [id, link]),
  );
  return {
    rig,
    links,
    coordinates,
    whole: true,
    freedoms: [],
    names: numberRigNames(rig, openReport()),
    places: rig.links.map(({ id }): number => places.get(id)!),
  };
}
