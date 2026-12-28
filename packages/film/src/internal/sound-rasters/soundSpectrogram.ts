import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

import { setPixel } from "../sound-limiting/setPixel";
import type { IFourier } from "../sound-spectrum/IFourier";
import { prepareFourier } from "../sound-spectrum/prepareFourier";
import { SOUND_EVIDENCE_RASTERS } from "./SOUND_EVIDENCE_RASTERS";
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
 * Render a Hann-windowed short-time Fourier transform (STFT) magnitude
 * spectrogram as an RGBA8 inspection raster.
 *
 * @reference [Harris (1978), "On the Use of Windows for Harmonic Analysis with the Discrete Fourier Transform"](https://doi.org/10.1109/PROC.1978.10837):
 *   symmetric Hann window and short-time DFT magnitude spectrum
 */
export function soundSpectrogram(
  pcm: Float32Array<ArrayBufferLike>,
  width: number = SOUND_EVIDENCE_RASTERS.spectrogram.width,
  height: number = SOUND_EVIDENCE_RASTERS.spectrogram.height,
  channels: number = 2,
): IAutoMovieProductionSoundRaster {
  assertRasterInput(pcm, width, height, "spectrogram", channels);
  const rgba: Uint8Array<ArrayBuffer> = new Uint8Array(width * height * 4);
  const frames: number = pcm.length / channels;
  if (frames === 0) {
    for (let i: number = 0; i < rgba.length; i += 4) {
      rgba[i + 2] = 180;
      rgba[i + 3] = 255;
    }
    return { width, height, rgba };
  }
  const windowSize: number = STFT_WINDOW_SIZE;
  const halfWindow: number = windowSize / 2;
  // Every nonempty column includes its center tap. The first and last
  // columns therefore bound all tap offsets the raster will use.
  const lastCenter: number = Math.floor((frames * (width - 1)) / width);
  const firstOffset: number = Math.max(0, halfWindow - lastCenter);
  const endOffset: number = Math.min(windowSize, frames + halfWindow);
  const windowLength: number = endOffset - firstOffset;
  const window: Float64Array = new Float64Array(windowLength);
  if (windowLength === 1) {
    const pos: number = firstOffset;
    window[0] =
      pos === 0 || pos === HANN_PERIOD_SAMPLES
        ? 0
        : 0.5 - 0.5 * AutoMovieGeometryMath.cos((2 * Math.PI * pos) / HANN_PERIOD_SAMPLES);
  } else if (windowLength > 1) {
    const step: number = (2 * Math.PI) / HANN_PERIOD_SAMPLES;
    const stepCos: number = AutoMovieGeometryMath.cos(step);
    const stepSin: number = AutoMovieGeometryMath.sin(step);
    let c: number =
      firstOffset === 0
        ? 1
        : AutoMovieGeometryMath.cos(firstOffset * step);
    let s: number =
      firstOffset === 0
        ? 0
        : AutoMovieGeometryMath.sin(firstOffset * step);
    for (let tap: number = 0; tap < windowLength; ++tap) {
      const pos: number = firstOffset + tap;
      window[tap] = pos === 0 || pos === HANN_PERIOD_SAMPLES ? 0 : 0.5 - 0.5 * c;
      const nextC: number = c * stepCos - s * stepSin;
      const nextS: number = s * stepCos + c * stepSin;
      c = nextC;
      s = nextS;
    }
  }
  const fourier: IFourier = prepareFourier(windowSize);
  const real: Float64Array = new Float64Array(windowSize);
  const imaginary: Float64Array = new Float64Array(windowSize);
  const binRed: Uint8Array = new Uint8Array(129);
  const binGreen: Uint8Array = new Uint8Array(129);
  const binBlue: Uint8Array = new Uint8Array(129);
  const levelStamp: Int32Array = new Int32Array(129);
  const rowBins: Int32Array = new Int32Array(height);
  for (let y: number = 0; y < height; ++y)
    rowBins[y] = 1 + Math.floor(((height - 1 - y) * 127) / height);

  let previousCenter: number = -1;
  for (let x: number = 0; x < width; ++x) {
    const center: number = Math.floor((frames * x) / width);
    if (center !== previousCenter) {
      previousCenter = center;
      const start: number = Math.max(0, halfWindow - center);
      const end: number = Math.min(windowSize, frames - center + halfWindow);
      const tapStart: number = start - firstOffset;
      const tapEnd: number = end - firstOffset;
      real.fill(0);
      imaginary.fill(0);
      if (windowLength !== 0) {
        for (let tap: number = tapStart; tap < tapEnd; ++tap) {
          const sample: number = center + tap + firstOffset - halfWindow;
          let sum: number = 0;
          for (let channel: number = 0; channel < channels; ++channel)
            sum += pcm[sample * channels +
            channel]!;
          real[firstOffset + tap] = (sum / channels) * window[tap]!;
        }
        fourier.forward(real, imaginary);
      }
      const stamp: number = x + 1;
      for (let y: number = 0; y < height; ++y) {
        const bin: number = rowBins[y]!;
        if (levelStamp[bin] !== stamp) {
          const level: number = clamp(
            ((20 *
              AutoMovieGeometryMath.log(
                AutoMovieGeometryMath.hypot(real[bin]!, imaginary[bin]!) /
                  HANN_COHERENT_DIVISOR +
                  MAGNITUDE_FLOOR,
              )) /
              Math.LN10 +
              DYNAMIC_RANGE_DB) /
              DYNAMIC_RANGE_DB,
            0,
            1,
          );
          binRed[bin] = Math.round(255 * level * level);
          binGreen[bin] = Math.round(255 * Math.sqrt(level));
          binBlue[bin] = Math.round(180 * (1 - level) + 50 * level);
          levelStamp[bin] = stamp;
        }
        setPixel(rgba, width, x, y, binRed[bin]!, binGreen[bin]!, binBlue[bin]!);
      }
    } else {
      for (let y: number = 0; y < height; ++y) {
        const bin: number = rowBins[y]!;
        setPixel(rgba, width, x, y, binRed[bin]!, binGreen[bin]!, binBlue[bin]!);
      }
    }
  }
  return { width, height, rgba };
}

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
