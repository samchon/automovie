import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** The frames of a file whose decoding proved them continuous from zero. */
export interface IPresentationGrid {
  readonly frameCount: number;

  /** Seconds per tick of the stream. */
  readonly timeBase: IAutoMovieDeliveryContentAudit.Ratio;
  readonly ticksPerFrame: number;
}
