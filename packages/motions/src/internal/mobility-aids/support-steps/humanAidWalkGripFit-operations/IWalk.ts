import type { IHumanAidWalkGripStation } from "../IHumanAidWalkGripStation";
import type { ShapeDistance } from "./ShapeDistance";

/**
 * One station of the walk and the distance of its frame to the grip rod.
 */
export interface IWalk {
  station: IHumanAidWalkGripStation;
  distance: ReturnType<ShapeDistance>;
}
