import type { IAutoMovieRigidTransform } from "@automovie/interface";

import { HUMAN_PERFORMANCE_PROP_MATERIAL } from "../../material-contact/site/HUMAN_PERFORMANCE_PROP_MATERIAL";
import type { IHumanPerformancePropMaterialReader } from "../../material-contact/site/IHumanPerformancePropMaterialReader";
import type { prepareHumanPropSite } from "../../object-articulation/prepareHumanPropSite";

/** Place a site on its carrier's frame while retaining the live articulation. */
export function prepareCarriedSite(
  reader: IHumanPerformancePropMaterialReader,
  id: string,
): ((
  film: number,
  carrier?: IAutoMovieRigidTransform,
) => ReturnType<ReturnType<typeof prepareHumanPropSite>>) | undefined {
  const site: ReturnType<typeof prepareHumanPropSite> | undefined = reader.prepareSite?.(
    id,
  );
  if (site === undefined) return undefined;
  // A custom site reader owns its entire sample and accepts only the clock.
  if (reader[HUMAN_PERFORMANCE_PROP_MATERIAL] === undefined)
    return (film: number) => site(film);
  return (film: number, carrier?: IAutoMovieRigidTransform) =>
    site(film, undefined, undefined, carrier);
}
