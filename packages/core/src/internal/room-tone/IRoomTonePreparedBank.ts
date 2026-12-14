import type { IRoomToneBand } from "./IRoomToneBand";

/** One tilt's prepared bank and its power gain for white input. */
export interface IRoomTonePreparedBank {
  /** The fitted bands, read without change. */
  readonly bands: readonly IRoomToneBand[];

  /** The bank's power gain, `roomToneBankPower(bands)`. */
  readonly power: number;
}
