import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import { preparePlanarPolygonProject } from "../planar-polygon/preparePlanarPolygonProject";
import type { IPhysicalDisturbanceFollowHold } from "./IPhysicalDisturbanceFollowHold";
import { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";
import { preparePhysicalDisturbanceFollowReentry } from "./preparePhysicalDisturbanceFollowReentry";

/** Prepare the pivot's hold on a support. */
export function preparePhysicalDisturbanceFollowHold(
  support: readonly AutoMovieEnginePhysicalPlanarPolygon.IPoint[],
  omega: number,
  inside: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean,
): IPhysicalDisturbanceFollowHold {
  return {
    inside,
    project: preparePlanarPolygonProject(support, inside),
    crossing: preparePhysicalDisturbanceFollowCrossing(support, omega, inside),
    reentry: preparePhysicalDisturbanceFollowReentry(support, omega),
  };
}
