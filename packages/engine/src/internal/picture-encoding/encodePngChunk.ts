import { CRC32_TABLE } from "./CRC32_TABLE";
import { writeUint32BigEndian } from "./writeUint32BigEndian";

/**
 * One PNG chunk: length, four-letter type, data and the CRC-32 of type and
 * data (PNG, W3C second edition, section 5.3).
 */
export function encodePngChunk(type: string, data: Uint8Array): Uint8Array {
  const out: Uint8Array = new Uint8Array(12 + data.length);
  writeUint32BigEndian(out, 0, data.length);
  for (let i: number = 0; i < 4; ++i) out[4 + i] = type.charCodeAt(i);
  out.set(data, 8);
  let crc: number = 0xffffffff;
  for (let i: number = 4; i < 8 + data.length; ++i)
    crc = CRC32_TABLE[(crc ^ out[i]!) & 0xff]! ^ (crc >>> 8);
  writeUint32BigEndian(out, 8 + data.length, (crc ^ 0xffffffff) >>> 0);
  return out;
}
