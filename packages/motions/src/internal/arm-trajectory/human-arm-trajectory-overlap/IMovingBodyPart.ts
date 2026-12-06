import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";

export interface IMovingBodyPart {
  box: HumanArmTrajectoryBox;
  shapeBoxes: readonly HumanArmTrajectoryBox[];
}
