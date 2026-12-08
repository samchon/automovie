import type { IAutoMovieMotionHumanReach } from "@automovie/interface";

export type HumanThreadInput = Omit<
  IAutoMovieMotionHumanReach.IThread<string>,
  "material" | "phases" | "times"
>;
