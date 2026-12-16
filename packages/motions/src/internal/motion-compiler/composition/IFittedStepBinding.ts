import type { IAutoMovieMotionHumanAuthoring } from "@automovie/interface";

/** Publication inputs read after a fixed interval has been admitted. */
export type IFittedStepBinding = Pick<
  IAutoMovieMotionHumanAuthoring.IPrepare,
  "base" | "interrupts" | "yields" | "balance" | "decisive"
>;
