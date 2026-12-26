import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

import { AutoMovieFilmProductionSoundEvidenceRasters } from "../../sound/AutoMovieFilmProductionSoundEvidenceRasters";
import { setPixel } from "../sound-limiting/setPixel";
import { assertRasterInput } from "./assertRasterInput";

const clamp = AutoMovieGeometryMath.clamp;

/**
 * Short-time DFT window length in samples (`256`, yielding `128` positive
 * frequency bins `1..128` for audio inspection rasters).
 */
const STFT_WINDOW_SIZE: number = 256;

/**
 * Symmetric Hann window period in samples (`STFT_WINDOW_SIZE - 1 = 255`),
 * placing exact zeros at endpoints `tap = 0` and `tap = 255`.
 */
const HANN_PERIOD_SAMPLES: number = STFT_WINDOW_SIZE - 1;

/**
 * Coherent-gain normalization divisor in samples (`STFT_WINDOW_SIZE / 2 = 128`,
 * the asymptotic coherent sum `(N - 1) / 2` of the 256-point Hann window),
 * scaling a full-scale sinusoid's DFT magnitude into `[0, 1]`.
 */
const HANN_COHERENT_DIVISOR: number = STFT_WINDOW_SIZE / 2;

/**
 * Normalized linear DFT magnitude floor (`1e-7`, dimensionless = `-140 dB`)
 * preventing `log(0)` on silent windows.
 */
const MAGNITUDE_FLOOR: number = 1e-7;

/**
 * Display dynamic range in decibels (`100 dB`, mapping `[-100 dB, 0 dB]` to
 * `[0, 1]`, spanning full 16-bit PCM dynamic range `96.3 dB`).
 */
const DYNAMIC_RANGE_DB: number = 100;

/**
 * Render a Hann-windowed short-time Fourier transform (STFT) magnitude
 * spectrogram as an RGBA8 inspection raster.
 *
 * @reference [Harris (1978), "On the Use of Windows for Harmonic Analysis with the Discrete Fourier Transform"](https://doi.org/10.1109/PROC.1978.10837):
 *   symmetric Hann window and short-time DFT magnitude spectrum
 */
export function soundSpectrogram(
  pcm: Float32Array<ArrayBufferLike>,
  width: number = AutoMovieFilmProductionSoundEvidenceRasters.spectrogram
    .width,
  height: number = AutoMovieFilmProductionSoundEvidenceRasters.spectrogram
    .height,
  channels: number = 2,
): IAutoMovieProductionSoundRaster {
  assertRasterInput(pcm, width, height, "spectrogram", channels);
  const rgba: Uint8Array<ArrayBuffer> = new Uint8Array(width * height * 4);
  const frames: number = pcm.length / channels;
  const windowSize: number = STFT_WINDOW_SIZE;
  const halfWindow: number = windowSize / 2;
  // Every nonempty column includes its center tap. The first and last
  // columns therefore bound all tap offsets the raster will use.
  const lastCenter: number = Math.floor((frames * (width - 1)) / width);
  const firstOffset: number = Math.max(0, halfWindow - lastCenter);
  const endOffset: number = Math.min(windowSize, frames + halfWindow);
  const windowLength: number = endOffset - firstOffset;
  const window: Float64Array = new Float64Array(windowLength);
  for (let tap: number = 0; tap < windowLength; ++tap)
    window[tap] =
      0.5 -
      0.5 *
        AutoMovieGeometryMath.cos(
          (2 * Math.PI * (firstOffset + tap)) / HANN_PERIOD_SAMPLES,
        );
  const phases: ([cosine: Float64Array, sine: Float64Array] | undefined)[] =
    new Array(129);
  const weightedBuffer: Float64Array = new Float64Array(windowLength);
  const levelValues: Float64Array = new Float64Array(129);
  const levelStamp: Int32Array = new Int32Array(129);
  const rowBins: Int32Array = new Int32Array(height);
  for (let y: number = 0; y < height; ++y)
    rowBins[y] = 1 + Math.floor(((height - 1 - y) * 127) / height);

  for (let x: number = 0; x < width; ++x) {
    const center: number = Math.floor((frames * x) / width);
    const start: number = Math.max(0, halfWindow - center);
    const end: number = Math.min(windowSize, frames - center + halfWindow);
    const tapStart: number = start - firstOffset;
    const tapEnd: number = end - firstOffset;
    if (windowLength !== 0) {
      for (let tap: number = tapStart; tap < tapEnd; ++tap) {
        const sample: number = center + tap + firstOffset - halfWindow;
        let sum: number = 0;
        for (let channel: number = 0; channel < channels; ++channel)
          sum += pcm[sample * channels +
          channel]!;
        weightedBuffer[tap] = (sum / channels) * window[tap]!;
      }
    }
    const stamp: number = x + 1;
    for (let y: number = 0; y < height; ++y) {
      const bin: number = rowBins[y]!;
      let level: number;
      if (levelStamp[bin] === stamp) {
        level = levelValues[bin]!;
      } else {
        let real: number = 0;
        let imaginary: number = 0;
        if (windowLength !== 0) {
          let phase: [Float64Array, Float64Array] | undefined = phases[bin];
          if (phase === undefined) {
            const cosine: Float64Array = new Float64Array(windowLength);
            const sine: Float64Array = new Float64Array(windowLength);
            for (let tap: number = 0; tap < windowLength; ++tap) {
              const angle: number =
                (2 * Math.PI * bin * (firstOffset + tap)) / windowSize;
              cosine[tap] = AutoMovieGeometryMath.cos(angle);
              sine[tap] = AutoMovieGeometryMath.sin(angle);
            }
            phase = [cosine, sine];
            phases[bin] = phase;
          }
          const cosine: Float64Array = phase[0];
          const sine: Float64Array = phase[1];
          for (let tap: number = tapStart; tap < tapEnd; ++tap) {
            const weighted: number = weightedBuffer[tap]!;
            real += weighted * cosine[tap]!;
            imaginary -= weighted * sine[tap]!;
          }
        }
        level = clamp(
          ((20 *
            AutoMovieGeometryMath.log(
              AutoMovieGeometryMath.hypot(real, imaginary) /
                HANN_COHERENT_DIVISOR +
                MAGNITUDE_FLOOR,
            )) /
            Math.LN10 +
            DYNAMIC_RANGE_DB) /
            DYNAMIC_RANGE_DB,
          0,
          1,
        );
        levelValues[bin] = level;
        levelStamp[bin] = stamp;
      }
      const red: number = Math.round(255 * level * level);
      const green: number = Math.round(255 * Math.sqrt(level));
      const blue: number = Math.round(180 * (1 - level) + 50 * level);
      setPixel(rgba, width, x, y, red, green, blue);
    }
  }
  return { width, height, rgba };
}
