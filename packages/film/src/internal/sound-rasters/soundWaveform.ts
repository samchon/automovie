import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";

import { AutoMovieFilmProductionSoundEvidenceRasters } from "../../sound/AutoMovieFilmProductionSoundEvidenceRasters";
import { setPixel } from "../sound-limiting/setPixel";
import { assertRasterInput } from "./assertRasterInput";
import { rasterBackground } from "./rasterBackground";

/**
 * Visualization design choice: top and bottom edge margin in pixels (`2 px`) so
 * full-scale `±1.0` peaks stay visibly clear of the raster border for any
 * `height >= 1` (clamped at zero when `height < 4`).
 */
const EDGE_MARGIN_PIXELS: number = 2;

/**
 * Visualization design choice: 8-bit sRGB `[R, G, B]` trace colour (`75, 222,
 * 190`, high-contrast teal on the dark waveform inspection background).
 */
const TRACE_RGB: readonly [number, number, number] = [75, 222, 190];

export function soundWaveform(
  pcm: Float32Array<ArrayBufferLike>,
  width: number = AutoMovieFilmProductionSoundEvidenceRasters.waveform.width,
  height: number = AutoMovieFilmProductionSoundEvidenceRasters.waveform
    .height,
  channels: number = 2,
): IAutoMovieProductionSoundRaster {
  assertRasterInput(pcm, width, height, "waveform", channels);
  const rgba: Uint8Array<ArrayBufferLike> = rasterBackground(width, height);
  const frames: number = pcm.length / channels;
  const middle: number = Math.floor(height / 2);
  for (let x: number = 0; x < width; ++x) {
    const from: number = Math.floor((frames * x) / width);
    const to: number = Math.max(
      from + 1,
      Math.floor((frames * (x + 1)) / width),
    );
    let amplitude: number = 0;
    for (
      let at: number = from *
      channels;
      at < Math.min(to, frames) * channels;
      ++at
    )
      amplitude = Math.max(amplitude, Math.abs(pcm[at]!));
    const radius: number = Math.round(
      amplitude * Math.max(0, height / 2 - EDGE_MARGIN_PIXELS),
    );
    for (
      let y: number = Math.max(0, middle - radius);
      y <= Math.min(height - 1, middle + radius);
      ++y
    )
      setPixel(rgba, width, x, y, TRACE_RGB[0], TRACE_RGB[1], TRACE_RGB[2]);
  }
  return { width, height, rgba };
}
