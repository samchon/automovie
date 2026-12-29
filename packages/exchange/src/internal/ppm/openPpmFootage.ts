import type { AutoMovieIngestFootage } from "../../image/AutoMovieIngestFootage";
import type { IAutoMovieGltfInspection } from "../../model/IAutoMovieGltfInspection";
import { takePart } from "../fault/takePart";
import type { IPpmHeader } from "./IPpmHeader";
import { decodePpmRgba8Frame } from "./decodePpmRgba8Frame";
import { parsePpmHeader } from "./parsePpmHeader";

/**
 * Index all Netpbm P6 frames in a multi-image byte stream by header alone with
 * zero pixel reads or pixel allocations, decoding individual frames on demand.
 */
export function openPpmFootage(
  bytes: Uint8Array,
  options: AutoMovieIngestFootage.IPpmOptions,
): AutoMovieIngestFootage.IStream {
  if (
    options.maxFrames !== undefined &&
    (!Number.isSafeInteger(options.maxFrames) || options.maxFrames <= 0)
  )
    throw new Error("PPM footage decoding requires a positive maxFrames budget");

  const headers: IPpmHeader[] = [parsePpmHeader(bytes, options, 0)];
  const findings: IAutoMovieGltfInspection.IFinding[] = [];
  for (;;) {
    const last: IPpmHeader = headers[headers.length - 1]!;
    if (last.rasterEnd >= bytes.length) break;
    if (options.maxFrames !== undefined && headers.length >= options.maxFrames) {
      findings.push({
        path: `byte ${last.rasterEnd}`,
        reason: `Footage stream exceeded maxFrames (${options.maxFrames}). Only the first ${headers.length} frames were indexed.`,
      });
      break;
    }
    const next: IPpmHeader | null = takePart(
      findings,
      (): IPpmHeader => parsePpmHeader(bytes, options, last.rasterEnd),
      null,
      "The bytes behind the frame were not read.",
    );
    if (next === null) break;
    headers.push(next);
  }

  const frames: readonly AutoMovieIngestFootage.IFrameHeader[] = headers.map(
    ({
      width,
      height,
      maximum,
    }: IPpmHeader): AutoMovieIngestFootage.IFrameHeader => ({
      width,
      height,
      maximum,
    }),
  );

  return {
    frameCount: headers.length,
    frames,
    ...(findings.length === 0 ? {} : { findings }),
    decodeFrame(index: number): AutoMovieIngestFootage.IFrame | null {
      if (!Number.isInteger(index) || index < 0 || index >= headers.length)
        return null;
      return decodePpmRgba8Frame(bytes, headers[index]!, options.transfer);
    },
  };
}
