import type { IAutoMovieMotionHumanFlight } from "@automovie/interface";

export type IFeetFirstWaterPath = Pick<IAutoMovieMotionHumanFlight.IWaterEntryPrepared, "time" | "hips" | "velocity" | "hipsAt">;
