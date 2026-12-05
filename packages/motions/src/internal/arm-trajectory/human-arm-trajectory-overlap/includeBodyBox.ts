import type { HumanArmTrajectoryBox } from "../clearance/HumanArmTrajectoryBox";
import { includeHumanArmTrajectoryBall } from "../clearance/includeHumanArmTrajectoryBall";

export function includeBodyBox(
  into: HumanArmTrajectoryBox,
  box: HumanArmTrajectoryBox,
): void {
  includeHumanArmTrajectoryBall(into, box.min, 0);
  includeHumanArmTrajectoryBall(into, box.max, 0);
}
