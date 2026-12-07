import type { AutoMovieEnginePhysicalPlanarPolygon } from "../../physics/AutoMovieEnginePhysicalPlanarPolygon";
import type { preparePhysicalDisturbanceFollowCrossing } from "./preparePhysicalDisturbanceFollowCrossing";
import type { preparePhysicalDisturbanceFollowReentry } from "./preparePhysicalDisturbanceFollowReentry";

/** A support's readers while the pivot is held on it. */
export interface IPhysicalDisturbanceFollowHold {
  inside: (point: AutoMovieEnginePhysicalPlanarPolygon.IPoint) => boolean;
  project: (
    point: AutoMovieEnginePhysicalPlanarPolygon.IPoint,
  ) => AutoMovieEnginePhysicalPlanarPolygon.IPoint;
  crossing: ReturnType<typeof preparePhysicalDisturbanceFollowCrossing>;
  reentry: ReturnType<typeof preparePhysicalDisturbanceFollowReentry>;
}
