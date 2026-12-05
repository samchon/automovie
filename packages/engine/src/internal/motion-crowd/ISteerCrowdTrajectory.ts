import type { IMotionTrajectoryFixed } from "../motion-trajectory/sampling/IMotionTrajectoryFixed";

export type ISteerCrowdTrajectory = Pick<
  IMotionTrajectoryFixed,
  "times" | "at" | "slice"
>;
