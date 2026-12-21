import type { IHumanCanonicalChartEntry } from "./IHumanCanonicalChartEntry";

/** One part's validated canonical chart assignment inside a human UDIM layout. */
export interface IHumanCanonicalPartChart {
  /** Model part id (`"body"`, `"eye.globe"`, `"eye.globe.mirror"`, mouth part id). */
  readonly partId: string;

  /** Canonical semantic chart entry. */
  readonly chart: IHumanCanonicalChartEntry;

  /** Global face indices claimed by this chart across the combined human figure. */
  readonly faceIndices: Int32Array;
}
