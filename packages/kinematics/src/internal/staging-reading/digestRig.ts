import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieResolvedRig, IAutoMovieRig } from "@automovie/interface";

const TAG_NULL: number = 0;
const TAG_FALSE: number = 1;
const TAG_TRUE: number = 2;
const TAG_NUMBER: number = 3;
const TAG_STRING: number = 4;
const TAG_ARRAY: number = 5;
const TAG_F64: number = 6;
const TAG_U32: number = 7;
const TAG_OBJECT: number = 8;

const F64_SCRATCH: Float64Array = new Float64Array(1);
const F64_BYTES: Uint8Array = new Uint8Array(F64_SCRATCH.buffer);
let sharedBuffer: Uint8Array = new Uint8Array(8192);
let bufferInUse: boolean = false;

/**
 * Digest what a rig says, without the places in files where it was written.
 *
 * Encodes all canonical fields and raw typed-array bytes directly into one contiguous
 * byte buffer without deep-cloning the rig or formatting JSON text.
 */
export function digestRig(
  rig: IAutoMovieRig,
  structure?: string,
): Pick<IAutoMovieResolvedRig, "digest" | "structure"> {
  const digest: string = encodeRig(rig, false);
  if (structure !== undefined) return { digest, structure };
  let hasDrawn: boolean = false;
  for (let i: number = 0; i < rig.links.length; ++i) {
    if (rig.links[i]!.drawn !== undefined) {
      hasDrawn = true;
      break;
    }
  }
  if (!hasDrawn) return { digest };
  return { digest, structure: encodeRig(rig, true) };
}

function encodeRig(rig: IAutoMovieRig, omitDrawn: boolean): string {
  const reentrant: boolean = bufferInUse;
  bufferInUse = true;
  let buf: Uint8Array = reentrant ? new Uint8Array(8192) : sharedBuffer;
  let len: number = 0;

  const reserve = (extra: number): void => {
    const needed: number = len + extra;
    if (needed <= buf.length) return;
    let next: number = buf.length * 2;
    while (next < needed) next *= 2;
    const grown: Uint8Array = new Uint8Array(next);
    grown.set(buf.subarray(0, len), 0);
    buf = grown;
    if (!reentrant) sharedBuffer = grown;
  };

  const writeByte = (b: number): void => {
    reserve(1);
    buf[len++] = b;
  };

  const writeU32 = (n: number): void => {
    reserve(4);
    buf[len++] = n & 0xff;
    buf[len++] = (n >>> 8) & 0xff;
    buf[len++] = (n >>> 16) & 0xff;
    buf[len++] = (n >>> 24) & 0xff;
  };

  const writeString = (text: string): void => {
    const n: number = text.length;
    reserve(4 + n * 3);
    const countPos: number = len;
    len += 4;
    const start: number = len;
    for (let i: number = 0; i < n; ++i) {
      const c: number = text.charCodeAt(i);
      if (c < 0x80) {
        buf[len++] = c;
      } else if (c < 0x800) {
        buf[len++] = 0xc0 | (c >> 6);
        buf[len++] = 0x80 | (c & 0x3f);
      } else if (c >= 0xd800 && c <= 0xdbff && i + 1 < n) {
        const next: number = text.charCodeAt(i + 1);
        if (next >= 0xdc00 && next <= 0xdfff) {
          const cp: number = 0x10000 + ((c - 0xd800) << 10) + (next - 0xdc00);
          buf[len++] = 0xf0 | (cp >> 18);
          buf[len++] = 0x80 | ((cp >> 12) & 0x3f);
          buf[len++] = 0x80 | ((cp >> 6) & 0x3f);
          buf[len++] = 0x80 | (cp & 0x3f);
          ++i;
        } else {
          buf[len++] = 0xef;
          buf[len++] = 0xbf;
          buf[len++] = 0xbd;
        }
      } else if (c >= 0xd800 && c <= 0xdfff) {
        buf[len++] = 0xef;
        buf[len++] = 0xbf;
        buf[len++] = 0xbd;
      } else {
        buf[len++] = 0xe0 | (c >> 12);
        buf[len++] = 0x80 | ((c >> 6) & 0x3f);
        buf[len++] = 0x80 | (c & 0x3f);
      }
    }
    const byteLen: number = len - start;
    buf[countPos] = byteLen & 0xff;
    buf[countPos + 1] = (byteLen >>> 8) & 0xff;
    buf[countPos + 2] = (byteLen >>> 16) & 0xff;
    buf[countPos + 3] = (byteLen >>> 24) & 0xff;
  };

  const writeObject = (obj: Record<string, unknown>, skipDrawn: boolean): void => {
    const keys: string[] = Object.keys(obj);
    keys.sort();
    writeByte(TAG_OBJECT);
    let count: number = 0;
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      if (k === "location" || (skipDrawn && k === "drawn")) continue;
      if (obj[k] !== undefined) ++count;
    }
    writeU32(count);
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      if (k === "location" || (skipDrawn && k === "drawn")) continue;
      const v: unknown = obj[k];
      if (v === undefined) continue;
      writeString(k);
      writeValue(v);
    }
  };

  const writeValue = (value: unknown): void => {
    if (value === null) {
      writeByte(TAG_NULL);
      return;
    }
    const kind: string = typeof value;
    if (kind === "number") {
      writeByte(TAG_NUMBER);
      const num: number = value as number;
      F64_SCRATCH[0] = num === 0 ? 0 : num;
      reserve(8);
      buf[len++] = F64_BYTES[0]!;
      buf[len++] = F64_BYTES[1]!;
      buf[len++] = F64_BYTES[2]!;
      buf[len++] = F64_BYTES[3]!;
      buf[len++] = F64_BYTES[4]!;
      buf[len++] = F64_BYTES[5]!;
      buf[len++] = F64_BYTES[6]!;
      buf[len++] = F64_BYTES[7]!;
      return;
    }
    if (kind === "string") {
      writeByte(TAG_STRING);
      writeString(value as string);
      return;
    }
    if (kind === "boolean") {
      writeByte(value ? TAG_TRUE : TAG_FALSE);
      return;
    }
    if (Array.isArray(value)) {
      writeByte(TAG_ARRAY);
      const n: number = value.length;
      writeU32(n);
      for (let i: number = 0; i < n; ++i) writeValue(value[i]);
      return;
    }
    if (value instanceof Float64Array || value instanceof Uint32Array) {
      writeByte(value instanceof Float64Array ? TAG_F64 : TAG_U32);
      writeU32(value.length);
      const raw: Uint8Array = new Uint8Array(value.buffer, value.byteOffset, value.byteLength);
      reserve(raw.length);
      buf.set(raw, len);
      len += raw.length;
      return;
    }
    writeObject(value as Record<string, unknown>, false);
  };

  try {
    const keys: string[] = Object.keys(rig);
    keys.sort();
    writeByte(TAG_OBJECT);
    let count: number = 0;
    const record = rig as unknown as Record<string, unknown>;
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      if (k === "location") continue;
      if (record[k] !== undefined) ++count;
    }
    writeU32(count);
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      if (k === "location") continue;
      const v: unknown = record[k];
      if (v === undefined) continue;
      writeString(k);
      if (omitDrawn && k === "links") {
        writeByte(TAG_ARRAY);
        writeU32(rig.links.length);
        for (let j: number = 0; j < rig.links.length; ++j)
          writeObject(rig.links[j]! as unknown as Record<string, unknown>, true);
      } else {
        writeValue(v);
      }
    }
    return AutoMovieGeometryPicture.digestAutoMovieBytes(buf.subarray(0, len));
  } finally {
    if (!reentrant) bufferInUse = false;
  }
}
