import type { IAutoMovieMotionHumanFlight } from "@automovie/interface";

export type IImmersionEntry = Pick<
  IAutoMovieMotionHumanFlight.IWaterEntryPrepared,
  "time" | "posture" | "hips" | "velocity" | "hipsAt" | "event"
>;
