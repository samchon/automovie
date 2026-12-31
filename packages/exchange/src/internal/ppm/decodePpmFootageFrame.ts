import type { IAutoMoviePpmImageDecodeOptions } from "@automovie/interface";

import type { AutoMovieIngestFootage } from "../../image/AutoMovieIngestFootage";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import type { IPpmHeader } from "./IPpmHeader";
import { decodePpmRgba8Frame } from "./decodePpmRgba8Frame";
import { parsePpmHeader } from "./parsePpmHeader";

/**
 * Decode a single Netpbm P6 footage frame from in-memory bytes directly into a
 * caller-owned top-down RGBA8 raster (`width * height * 4`, alpha 255).
 */
export function decodePpmFootageFrame(
  bytes: Uint8Array,
  options: IAutoMoviePpmImageDecodeOptions,
): AutoMovieIngestFootage.IFrame {
  const header: IPpmHeader = parsePpmHeader(bytes, options, 0);
  const trailing: IAutoMovieGltfInspection.IFinding[] =
    header.rasterEnd !== bytes.length
      ? [
          {
            path: `byte ${header.rasterEnd}`,
            reason: `${bytes.length - header.rasterEnd} bytes follow the frame and were not read; openPpm indexes a multi-frame stream.`,
          },
        ]
      : [];
  return decodePpmRgba8Frame(bytes, header, options.transfer, trailing);
}
