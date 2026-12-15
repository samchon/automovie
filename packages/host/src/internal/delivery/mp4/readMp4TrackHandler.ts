import type { IMp4Box } from "./IMp4Box";
import { readMp4Field } from "./readMp4Field";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

/**
 * The handler type of a track (`vide`, `soun`, ...).
 */
export function readMp4TrackHandler(buffer: Buffer, track: IMp4Box): string {
  const box: IMp4Box = readMp4OnlyChild(
    buffer,
    readMp4OnlyChild(buffer, track, "mdia"),
    "hdlr",
  );
  return buffer.toString("latin1", readMp4Field(box, 8, 4), box.start + 12);
}
