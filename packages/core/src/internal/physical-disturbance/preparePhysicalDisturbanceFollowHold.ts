import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";
import { preparePhysicalDisturbanceFollowReentry } from "./preparePhysicalDisturbanceFollowReentry";

/** Prepare the pivot's hold on a support. */
export function preparePhysicalDisturbanceFollowHold(
  support: readonly AutoMovieCorePhysicalPlanarPolygon.IPoint[],
  omega: number,
  inside: (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => boolean,
): IPhysicalDisturbanceFollowHold {
  return {
    inside,
    project: preparePlanarPolygonProject(support, inside),
    crossing: preparePhysicalDisturbanceFollowCrossing(support, omega, inside),
    reentry: preparePhysicalDisturbanceFollowReentry(support, omega),
  };
}
