import type { IAutoMovieProductionSoundRaster } from "@automovie/interface";
import { AutoMovieEngineProductionSoundEvidenceRasters } from "../../sound/AutoMovieEngineProductionSoundEvidenceRasters";
import { setPixel } from "../sound-limiting/setPixel";
import { assertRasterInput } from "./assertRasterInput";
import { rasterBackground } from "./rasterBackground";

export function soundWaveform(
  pcm: Float32Array<ArrayBufferLike>,
  width: number = AutoMovieEngineProductionSoundEvidenceRasters.waveform.width,
  height: number = AutoMovieEngineProductionSoundEvidenceRasters.waveform
    .height,
): IAutoMovieProductionSoundRaster {
  assertRasterInput(pcm, width, height, "waveform");
  const rgba: Uint8Array<ArrayBufferLike> = rasterBackground(width, height);
  const frames: number = pcm.length / 2;
  const middle: number = Math.floor(height / 2);
  for (let x: number = 0; x < width; ++x) {
    const from: number = Math.floor((frames * x) / width);
    const to: number = Math.max(
      from + 1,
      Math.floor((frames * (x + 1)) / width),
    );
    let amplitude: number = 0;
    for (let sample: number = from; sample < Math.min(to, frames); ++sample)
      amplitude = Math.max(
        amplitude,
        Math.abs(pcm[sample * 2]!),
        Math.abs(pcm[sample * 2 + 1]!),
      );
    const radius: number = Math.round(
      amplitude * Math.max(0, height / 2 - 2),
    );
    for (
      let y: number = Math.max(0, middle - radius);
      y <= Math.min(height - 1, middle + radius);
      ++y
    )
      setPixel(rgba, width, x, y, 75, 222, 190);
  }
  return { width, height, rgba };
}
