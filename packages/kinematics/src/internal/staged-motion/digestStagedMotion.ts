import { AutoMovieGeometryPicture } from "@automovie/geometry";
import type { IAutoMovieStagedMotion } from "@automovie/interface";

const TAG_NULL: number = 0;
const TAG_FALSE: number = 1;
const TAG_TRUE: number = 2;
const TAG_NUMBER: number = 3;
const TAG_STRING: number = 4;
const TAG_ARRAY: number = 5;
const TAG_TYPED_ARRAY: number = 6;
const TAG_OBJECT: number = 7;

const F64_SCRATCH: Float64Array = new Float64Array(1);
const F64_BYTES: Uint8Array = new Uint8Array(F64_SCRATCH.buffer);
let sharedBuffer: Uint8Array = new Uint8Array(8192);
let bufferInUse: boolean = false;

/**
 * Digest everything that a player reads of a motion in a single SHA-256 pass.
 *
 * Encodes all canonical fields and raw typed-array bytes directly into one contiguous
 * byte buffer without deep-cloning the motion or issuing per-array hashes, so the last
 * bit of every number counts and equal motions always produce the same digest. A rig
 * enters by its own digest, leaving out where it was written.
 */
export function digestStagedMotion(motion: IAutoMovieStagedMotion): string {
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
    // Worst-case UTF-8 expansion is 3 bytes per UTF-16 code unit plus 4-byte length prefix.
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

  const writeObject = (
    obj: Record<string, unknown>,
    skipKey: string | null,
    replaceKey: string | null,
    replaceValue: unknown,
  ): void => {
    const keys: string[] = Object.keys(obj);
    keys.sort();
    writeByte(TAG_OBJECT);
    let count: number = 0;
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      if (k === skipKey) continue;
      const v: unknown = k === replaceKey ? replaceValue : obj[k];
      if (v !== undefined) ++count;
    }
    writeU32(count);
    for (let i: number = 0; i < keys.length; ++i) {
      const k: string = keys[i]!;
      if (k === skipKey) continue;
      const v: unknown = k === replaceKey ? replaceValue : obj[k];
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
      // Canonicalize -0 to +0 to match JSON semantics while preserving exact IEEE-754 bits.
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
    if (ArrayBuffer.isView(value)) {
      writeByte(TAG_TYPED_ARRAY);
      writeString(value.constructor.name);
      const byteLen: number = value.byteLength;
      writeU32(byteLen);
      reserve(byteLen);
      buf.set(new Uint8Array(value.buffer, value.byteOffset, byteLen), len);
      len += byteLen;
      return;
    }
    writeObject(value as Record<string, unknown>, null, null, undefined);
  };

  try {
    // Encode top-level motion excluding `digest`, substituting `body.rig.digest` for each body's `rig`.
    const top = motion as unknown as Record<string, unknown>;
    const topKeys: string[] = Object.keys(top);
    topKeys.sort();
    writeByte(TAG_OBJECT);
    let topCount: number = 0;
    for (let i: number = 0; i < topKeys.length; ++i) {
      const k: string = topKeys[i]!;
      if (k !== "digest" && top[k] !== undefined) ++topCount;
    }
    writeU32(topCount);
    for (let i: number = 0; i < topKeys.length; ++i) {
      const k: string = topKeys[i]!;
      if (k === "digest") continue;
      const v: unknown = top[k];
      if (v === undefined) continue;
      writeString(k);
      if (k === "bodies") {
        writeByte(TAG_ARRAY);
        const bodies = motion.bodies;
        writeU32(bodies.length);
        for (let b: number = 0; b < bodies.length; ++b) {
          const body = bodies[b]!;
          writeObject(
            body as unknown as Record<string, unknown>,
            null,
            "rig",
            body.rig.digest,
          );
        }
      } else {
        writeValue(v);
      }
    }

    return AutoMovieGeometryPicture.digestAutoMovieBytes(buf.subarray(0, len));
  } finally {
    if (!reentrant) bufferInUse = false;
  }
}
