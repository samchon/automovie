import type { IAutoMovieMotionHumanFlight } from "@automovie/interface";

/** The water entry fields an immersion reads. */
export type IImmersionEntry = Pick<
  IAutoMovieMotionHumanFlight.IWaterEntryPrepared,
  "time" | "posture" | "hips" | "velocity" | "hipsAt" | "event"
>;
