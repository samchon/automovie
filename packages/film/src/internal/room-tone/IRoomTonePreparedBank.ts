import type { IRoomToneBand } from "./IRoomToneBand";
import type { IRoomToneSlope } from "./IRoomToneSlope";

/** The filters of one tilt: a slope followed by parallel octave bands. */
export interface IRoomTonePreparedBank {
  /** First-order sections the noise passes one after another. */
  readonly slope: readonly IRoomToneSlope[];

  /** The fitted octave bands, each fed by the end of the slope. */
  readonly bands: readonly IRoomToneBand[];

  /** Largest distance of an octave's energy from the tilt, in dB. */
  readonly error: number;

  /** Samples the filters run before their output is steady. */
  readonly runIn: number;

  /** Power gain of the filters for white input. */
  readonly power: number;
}
