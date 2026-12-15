import type { AutoMovieCorePhysicalPlanarPolygon } from "../../physics/collision/AutoMovieCorePhysicalPlanarPolygon";
import type { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";
import type { preparePhysicalDisturbanceFollowReentry } from "./preparePhysicalDisturbanceFollowReentry";

/** A support's readers while the pivot is held on it. */
export interface IPhysicalDisturbanceFollowHold {
  inside: (point: AutoMovieCorePhysicalPlanarPolygon.IPoint) => boolean;
  project: (
    point: AutoMovieCorePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieCorePhysicalPlanarPolygon.IPoint;
  crossing: ReturnType<typeof preparePhysicalDisturbanceFollowCrossing>;
  reentry: ReturnType<typeof preparePhysicalDisturbanceFollowReentry>;
}
