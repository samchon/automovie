import type { IMassTrack } from "./IMassTrack";

/** The whole way of a common mass in level axes. */
export interface IMassLaid extends IMassTrack {
  /** Seconds at which it or what acts on it may begin a new piece, with both ends, rising. Several may stand for one change. */
  readonly seconds: readonly number[];

  /** Those among them that come from the declaration and not from a calculation. */
  readonly stated: readonly number[];

  /** Local law boundaries and subdivisions required by this group's interpolation bound. */
  readonly required?: readonly number[];

  /** Calculated angular momentum knots before the recording clock joins nearby samples. */
  readonly turns?: readonly number[];

  /** Start of the first unresolved lift refinement in this course. */
  readonly unsettled?: number;

  /** Retained cuts when a flight edge already needed the group's clock, before transfers. */
  readonly joined?: readonly number[];
}
