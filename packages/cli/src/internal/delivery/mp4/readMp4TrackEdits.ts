import type { IMp4Box } from "./IMp4Box";
import type { IMp4Edit } from "./IMp4Edit";
import { readMp4Field } from "./readMp4Field";
import { readMp4OnlyChild } from "./readMp4OnlyChild";

/**
 * A track's edit list in resident order, empty when the track has no `edts`
 * box.
 */
export function readMp4TrackEdits(buffer: Buffer, track: IMp4Box): IMp4Edit[] {
  const container: IMp4Box | undefined = readMp4OnlyChild(
    buffer,
    track,
    "edts",
    true,
  );
  if (container === undefined) return [];
  const list: IMp4Box = readMp4OnlyChild(buffer, container, "elst");
  const wide: boolean = buffer[readMp4Field(list, 0, 1)] === 1;
  const count: number = buffer.readUInt32BE(readMp4Field(list, 4, 4));
  const size: number = wide ? 20 : 12;
  const entries: IMp4Edit[] = [];
  for (let entry: number = 0; entry < count; ++entry) {
    const at: number = readMp4Field(list, 8 + entry * size, size);
    const rate: number = at + (wide ? 16 : 8);
    entries.push({
      segmentDuration: wide
        ? buffer.readBigUInt64BE(at)
        : BigInt(buffer.readUInt32BE(at)),
      mediaTime: wide
        ? buffer.readBigInt64BE(at + 8)
        : BigInt(buffer.readInt32BE(at + 4)),
      mediaRateInteger: buffer.readInt16BE(rate),
      mediaRateFraction: buffer.readInt16BE(rate + 2),
    });
  }
  return entries;
}
