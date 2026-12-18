import type { AutoMovieCoreMotionCycle } from "@automovie/core";

/** A rejected footfall or clock setting. */
export type StrideRefusal =
  | AutoMovieCoreMotionCycle.MetachronalRefusal
  | "frequency"
  | "end";
