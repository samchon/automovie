import { AutoMovieGeometryMath } from "@automovie/geometry";
import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

import { AutoMovieFilmProductionSoundEvidenceRasters } from "../../sound/AutoMovieFilmProductionSoundEvidenceRasters";
import { setPixel } from "../sound-limiting/setPixel";
import { assertRasterInput } from "./assertRasterInput";

const clamp = AutoMovieGeometryMath.clamp;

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
  const windowSize: number = 256;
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
      0.5 * AutoMovieGeometryMath.cos((2 * Math.PI * (firstOffset + tap)) / 255);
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
              AutoMovieGeometryMath.hypot(real, imaginary) / 128 + 1e-7,
            )) /
            Math.LN10 +
            100) /
            100,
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
