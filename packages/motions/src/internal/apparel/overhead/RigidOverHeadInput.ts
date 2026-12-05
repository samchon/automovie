import type { IAutoMovieMotionHumanReach } from "@automovie/interface";

export type RigidOverHeadInput = Omit<
  IAutoMovieMotionHumanReach.IOverHead<string>,
  "phases" | "times"
>;
