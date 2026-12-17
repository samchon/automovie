import type { IAutoMovieMotionHumanAuthoring } from "@automovie/interface";

/** A source can supply only the clock and supporting part when no layers follow. */
export interface IMotionActionSource extends Pick<
  IAutoMovieMotionHumanAuthoring.IPrepareResult, "phases" | "base" | "interrupts" | "decisive"
> {
  readonly parts?: IAutoMovieMotionHumanAuthoring.IPrepareResult["parts"];
}
