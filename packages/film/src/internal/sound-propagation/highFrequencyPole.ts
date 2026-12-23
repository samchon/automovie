/**
 * The highest octave band for which ISO 9613 tabulates the loss in air, in Hz.
 * Air takes more from it than from all lower bands.
 */
const BAND: number = 8000;

/**
 * Pole of the low-pass filter `y = (1 - p) x + p y` that leaves low tones
 * alone and passes the band at 8 kHz with the given gain.
 *
 * With `c = cos(2 pi f / rate)` the squared response is
 * `(1 - p)^2 / (1 - 2 p c + p^2)`. Setting it to `g^2` gives a quadratic whose
 * root inside the unit circle is returned, so the loss of the band is the
 * declared one at every sample rate.
 *
 * @todo The propagation profile declares one loss for all high tones. Once it
 * declares one per octave band, a filter through all bands replaces this one.
 *
 * @param gain Linear gain of the band, from zero to one.
 */
export function highFrequencyPole(gain: number, sampleRate: number): number {
  if (gain >= 1) return 0;
  const cosine: number = Math.cos((2 * Math.PI * Math.min(BAND, sampleRate / 2)) / sampleRate);
  const square: number = gain * gain;
  const half: number = (1 - square * cosine) / (1 - square);
  return half - Math.sqrt(Math.max(0, half * half - 1));
}
