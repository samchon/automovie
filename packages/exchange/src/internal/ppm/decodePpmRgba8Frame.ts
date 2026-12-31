import type { IAutoMovieRgb8Image } from "@automovie/interface";

import type { AutoMovieIngestFootage } from "../../image/AutoMovieIngestFootage";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IPpmHeader } from "./IPpmHeader";

/**
 * Decode one indexed Netpbm raw P6 frame directly into a caller-owned top-down
 * RGBA8 raster (`width * height * 4` bytes, alpha 255), reporting truncated
 * rasters, clamped over-maxval samples and non-255 maxval scaling in `findings`.
 */
export function decodePpmRgba8Frame(
  bytes: Uint8Array,
  header: IPpmHeader,
  transfer: IAutoMovieRgb8Image["transfer"],
  extraFindings: readonly IAutoMovieGltfInspection.IFinding[] = [],
): AutoMovieIngestFootage.IFrame {
  const {
    width,
    height,
    maximum,
    rasterStart,
    rasterEnd,
    expectedSamples,
    sampleBytes,
  }: IPpmHeader = header;
  const findings: IAutoMovieGltfInspection.IFinding[] = [...extraFindings];
  const presentSamples: number = Math.floor(
    (rasterEnd - rasterStart) / sampleBytes,
  );
  if (presentSamples < expectedSamples)
    findings.push({
      path: "raster",
      reason: `Only ${presentSamples} of ${expectedSamples} samples are there. The others were read as 0.`,
    });

  const pixels: number = width * height;
  const rgba8: Uint8Array = new Uint8Array(pixels * 4);
  const direct255: boolean = maximum === 255 && sampleBytes === 1;
  let over: number = 0;
  let firstOver: string = "";

  if (direct255 && presentSamples === expectedSamples) {
    let src: number = rasterStart;
    let out: number = 0;
    for (let pixel: number = 0; pixel < pixels; ++pixel) {
      rgba8[out] = bytes[src]!;
      rgba8[out + 1] = bytes[src + 1]!;
      rgba8[out + 2] = bytes[src + 2]!;
      rgba8[out + 3] = 255;
      src += 3;
      out += 4;
    }
  } else {
    for (let pixel: number = 0; pixel < pixels; ++pixel) {
      const out: number = pixel * 4;
      const baseSample: number = pixel * 3;
      for (let channel: number = 0; channel < 3; ++channel) {
        const sampleIndex: number = baseSample + channel;
        if (sampleIndex >= presentSamples) {
          rgba8[out + channel] = 0;
          continue;
        }
        const raw: number =
          sampleBytes === 1
            ? bytes[rasterStart + sampleIndex]!
            : bytes[rasterStart + 2 * sampleIndex]! * 256 +
              bytes[rasterStart + 2 * sampleIndex + 1]!;
        let clamped: number = raw;
        if (raw > maximum) {
          if (over++ === 0)
            firstOver = `sample ${channel} of pixel ${pixel % width}, ${Math.floor(pixel / width)} is ${raw}`;
          clamped = maximum;
        }
        rgba8[out + channel] = direct255
          ? clamped
          : Math.round((clamped * 255) / maximum);
      }
      rgba8[out + 3] = 255;
    }
  }

  if (over !== 0)
    findings.push({
      path: "raster",
      reason: `${over} samples are above the maxval ${maximum} and became it; ${firstOver}.`,
    });
  if (maximum !== 255)
    findings.push({
      path: "maxval",
      reason: `The frame has maxval ${maximum}. Its samples were scaled to 255.`,
    });

  return {
    width,
    height,
    rgba8,
    transfer,
    ...(findings.length === 0 ? {} : { findings }),
  };
}
