import { writeMp4Box } from "./writeMp4Box";
import { writeMp4Words } from "./writeMp4Words";

/** The payload of a `moov` box: its header at `timescale`, then the boxes. */
export function writeMp4Movie(timescale: number, ...boxes: Buffer[]): Buffer {
  return Buffer.concat([
    writeMp4Box("mvhd", writeMp4Words(0, 0, 0, timescale, 0)),
    ...boxes,
  ]);
}
