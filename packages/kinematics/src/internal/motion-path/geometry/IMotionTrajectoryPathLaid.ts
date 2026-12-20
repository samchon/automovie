import type { IMotionTrajectoryPathCursor } from "./IMotionTrajectoryPathCursor";
import type { IMotionTrajectoryPathRow } from "./IMotionTrajectoryPathRow";

/** One laid row and where laying has reached after it. */
export interface IMotionTrajectoryPathLaid {
  row: IMotionTrajectoryPathRow;
  cursor: IMotionTrajectoryPathCursor;
}
