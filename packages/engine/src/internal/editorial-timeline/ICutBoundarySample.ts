import type { IAutoMovieSampledChannel } from "@automovie/interface";

/** The object channels sampled at one side of a cut. */
export interface ICutBoundarySample {
  success: true;

  /** Place of each channel key among {@link channels}. */
  places: ReadonlyMap<string, number>;

  /** Each channel's inclusive sample, or undefined before its track starts. */
  channels: readonly (IAutoMovieSampledChannel | undefined)[];

  /**
   * For the outgoing side, whether each channel's authoritative track changes
   * at the sampled second, so its inclusive sample is not a left limit.
   */
  discontinuities?: readonly boolean[];
}
