import type { ITruePeakLimiterSettings } from "./ITruePeakLimiterSettings";

/**
 * Settings of the master's true-peak limiter, `limitTruePeak`, where the
 * production's `IAutoMovieLoudnessIntent.limiter` leaves one out.
 *
 * `ceilingMarginDb` places the limiter's ceiling below the production's maximum
 * true peak, because the delivery audit reads the decoded AAC and lossy
 * encoding can raise true peak above the value before encoding; 1 dB is the
 * margin #4053 sets. `lookAheadSeconds` is the attack: the gain falls along a
 * straight ramp over 5 ms (240 samples at 48 kHz) before each peak, so the gain
 * change concentrates its spectrum below about 200 Hz, the reciprocal of the
 * ramp, instead of a click. `releaseSeconds` is the time constant of the
 * exponential return to unity gain; at 100 ms the gain moves slowly against the
 * period of the lowest speech and music fundamentals, so it does not distort
 * individual waveform cycles. Both lengths are design choices of this limiter,
 * not measured values.
 */
export const TRUE_PEAK_LIMITER: Readonly<ITruePeakLimiterSettings> =
  {
    ceilingMarginDb: 1,
    lookAheadSeconds: 0.005,
    releaseSeconds: 0.1,
  };
