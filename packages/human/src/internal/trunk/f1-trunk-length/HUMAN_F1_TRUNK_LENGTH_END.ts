import { humanF1PlacementPoint } from "../../native-body/f1-placement/humanF1PlacementPoint";
import { HUMAN_F1_TRUNK_LENGTH_FLOOR } from "./HUMAN_F1_TRUNK_LENGTH_FLOOR";
import { humanPathRunsLength } from "../../kinematics/path-runs/humanPathRunsLength";


/** F1's trunk path length, mm. */
export const HUMAN_F1_TRUNK_LENGTH_END: number = humanPathRunsLength([
  HUMAN_F1_TRUNK_LENGTH_FLOOR,
  humanF1PlacementPoint("axisCrown"),
]);
