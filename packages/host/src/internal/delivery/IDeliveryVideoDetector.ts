import type { IAutoMovieDeliveryContentAudit } from "@automovie/interface";

/** One FFmpeg filter that finds intervals of a condition in the picture. */
export interface IDeliveryVideoDetector {
  /**
   * The condition the audit reports.
   *
   * @todo A further condition needs `IAutoMovieDeliveryContentAudit.Detector`
   *   and `IThresholds` in `interface` to be open to names; any text then
   *   replaces this union.
   */
  readonly name: IAutoMovieDeliveryContentAudit.Detector;

  /** The filter and its settings for one film. */
  readonly filter: (
    thresholds: IAutoMovieDeliveryContentAudit.IThresholds,
    frameSeconds: number,
  ) => string;

  /** The metadata key on the frame that tells where an interval starts. */
  readonly start: string;

  /** The metadata key on the first frame after an interval. */
  readonly end: string;

  /**
   * Whether the start is told on the `same` frame it names, or later, once the
   * condition has lasted, naming an `earlier` frame.
   */
  readonly startCarrier: "same" | "earlier";

  /** The fewest frames that can show the condition. */
  readonly minimumFrames: number;

  /** Whether it judges only opaque pictures. */
  readonly opaqueOnly: boolean;
}
