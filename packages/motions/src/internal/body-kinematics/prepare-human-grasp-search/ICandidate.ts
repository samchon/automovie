import type { IHumanGraspPlacement } from "../../grasp/IHumanGraspPlacement";
import type { IFitted } from "./IFitted";
import type { ILiftReading } from "./ILiftReading";

/**
 * A fitted placement whose grasp error bounds every subsequent stroke.
 */
export interface ICandidate extends IHumanGraspPlacement {
  grasp: IFitted;
  floor: number;
  lift?: ILiftReading;
}
