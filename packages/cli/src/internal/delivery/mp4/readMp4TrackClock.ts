import type { IMp4Box } from "./IMp4Box";
import type { IMp4TrackClock } from "./IMp4TrackClock";
import { readMp4Field } from "./readMp4Field";

/**
 * The timescale and duration of a movie, track or media header, version 0
 * (32-bit times) or 1 (64-bit times). `mvhd` and `mdhd` store the timescale
 * before the duration; `tkhd` stores a track id and a reserved word there and
 * no timescale, so its timescale is reported as 0.
 */
export function readMp4TrackClock(
  buffer: Buffer,
  box: IMp4Box,
): IMp4TrackClock {
  const version: number = buffer[readMp4Field(box, 0, 1)]!;
  const wide: boolean = version === 1;
  if (box.type === "tkhd")
    return {
      timescale: 0,
      duration: wide
        ? buffer.readBigUInt64BE(readMp4Field(box, 28, 8))
        : BigInt(buffer.readUInt32BE(readMp4Field(box, 20, 4))),
    };
  const timescale: number = buffer.readUInt32BE(
    readMp4Field(box, wide ? 20 : 12, 4),
  );
  if (timescale === 0) throw new Error("a zero " + box.type + " timescale");
  return {
    timescale,
    duration: wide
      ? buffer.readBigUInt64BE(readMp4Field(box, 24, 8))
      : BigInt(buffer.readUInt32BE(readMp4Field(box, 16, 4))),
  };
}
