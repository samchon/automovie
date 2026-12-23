import type { AutoMovieSoundCurve } from "./AutoMovieSoundCurve";

/** A periodic wave of amplitude one, or the sum of its harmonics. */
export interface IAutoMovieSoundNodeOscillator {
  /** Discriminator. */
  readonly type: "oscillator";

  /**
   * Frequency in hertz. The wave has no jump while it changes.
   *
   * @minimum 0
   */
  readonly hz: AutoMovieSoundCurve;

  /**
   * Amplitude of the sine at once, twice, three times the frequency and so on. A
   * square wave is `[1, 0, 1/3, 0, 1/5]` as far as it is continued. A harmonic at
   * or above half the sample rate is left out.
   *
   * @minItems 1
   * @default [1]
   */
  readonly harmonics?: readonly number[];
}
