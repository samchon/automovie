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
): IAutoMovieProductionSoundRaster {
  assertRasterInput(pcm, width, height, "spectrogram");
  const rgba: Uint8Array<ArrayBuffer> = new Uint8Array(width * height * 4);
  const frames: number = pcm.length / 2;
  const windowSize: number = 256;
  const halfWindow: number = windowSize / 2;
  // Every nonempty column includes its center tap. The first and last
  // columns therefore bound all tap offsets the raster will use.
  const lastCenter: number = Math.floor((frames * (width - 1)) / width);
  const firstOffset: number = Math.max(0, halfWindow - lastCenter);
  const endOffset: number = Math.min(windowSize, frames + halfWindow);
  const window: Float64Array = new Float64Array(endOffset - firstOffset);
  for (let tap: number = 0; tap < window.length; ++tap)
    window[tap] =
      0.5 - 0.5 * Math.cos((2 * Math.PI * (firstOffset + tap)) / 255);
  const phases: [cosine: Float64Array, sine: Float64Array][] = [];
  for (let x: number = 0; x < width; ++x) {
    const center: number = Math.floor((frames * x) / width);
    const levels: Map<number, number> = new Map();
    for (let y: number = 0; y < height; ++y) {
      const bin: number = 1 + Math.floor(((height - 1 - y) * 127) / height);
      let level: number | undefined = levels.get(bin);
      if (level === undefined) {
        let real: number = 0;
        let imaginary: number = 0;
        if (window.length !== 0) {
          let phase = phases[bin];
          if (phase === undefined) {
            const cosine: Float64Array = new Float64Array(window.length);
            const sine: Float64Array = new Float64Array(window.length);
            for (let tap: number = 0; tap < window.length; ++tap) {
              const angle: number =
                (2 * Math.PI * bin * (firstOffset + tap)) / windowSize;
              cosine[tap] = Math.cos(angle);
              sine[tap] = Math.sin(angle);
            }
            phase = [cosine, sine];
            phases[bin] = phase;
          }
          const [cosine, sine] = phase;
          const start: number = Math.max(0, halfWindow - center);
          const end: number = Math.min(
            windowSize,
            frames - center + halfWindow,
          );
          for (let offset: number = start; offset < end; ++offset) {
            const sample: number = center + offset - halfWindow;
            const mono: number =
              (pcm[sample * 2]! + pcm[sample * 2 + 1]!) * 0.5;
            const tap: number = offset - firstOffset;
            const weighted: number = mono * window[tap]!;
            real += weighted * cosine[tap]!;
            imaginary -= weighted * sine[tap]!;
          }
        }
        level = clamp(
          (20 * Math.log10(Math.hypot(real, imaginary) / 128 + 1e-7) + 100) /
            100,
          0,
          1,
        );
        levels.set(bin, level);
      }
      const red: number = Math.round(255 * level * level);
      const green: number = Math.round(255 * Math.sqrt(level));
      const blue: number = Math.round(180 * (1 - level) + 50 * level);
      setPixel(rgba, width, x, y, red, green, blue);
    }
  }
  return { width, height, rgba };
}
