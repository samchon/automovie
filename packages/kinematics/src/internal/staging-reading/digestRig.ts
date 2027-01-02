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

interface IEncodeState {
  buf: Uint8Array;
  len: number;
  readonly reentrant: boolean;
  readonly drawnSpans: number[] | null;
}

/**
 * Digest what a rig says, without the places in files where it was written.
 *
 * Encodes all canonical fields and raw typed-array bytes in a single pass into one
 * contiguous byte buffer without deep-cloning the rig or formatting JSON text. When any
 * link carries a `drawn` margin and no explicit `structure` digest is supplied, the
 * already-encoded byte buffer is compacted in-place to excise only the `drawn` fields for
 * the structural digest, avoiding a second rig traversal.
 */
export function digestRig(
  rig: IAutoMovieRig,
  structure?: string,
): Pick<IAutoMovieResolvedRig, "digest" | "structure"> {
  const reentrant: boolean = bufferInUse;
  bufferInUse = true;
  const drawnSpans: number[] | null = structure === undefined ? [] : null;
  const state: IEncodeState = {
    buf: reentrant ? new Uint8Array(8192) : sharedBuffer,
    len: 0,
    reentrant,
    drawnSpans,
  };
  try {
    encodeRoot(state, rig);
    const digest: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
      state.buf.subarray(0, state.len),
    );
    if (structure !== undefined) return { digest, structure };
    if (drawnSpans === null || drawnSpans.length === 0) return { digest };

    // Decrement each affected link object's u32 field count in-place before shifting bytes.
    const buf: Uint8Array = state.buf;
    for (let i: number = 0; i < drawnSpans.length; i += 3) {
      const cp: number = drawnSpans[i]!;
      const prev: number =
        (buf[cp]! | (buf[cp + 1]! << 8) | (buf[cp + 2]! << 16) | (buf[cp + 3]! << 24)) >>> 0;
      const next: number = prev - 1;
      buf[cp] = next & 0xff;
      buf[cp + 1] = (next >>> 8) & 0xff;
      buf[cp + 2] = (next >>> 16) & 0xff;
      buf[cp + 3] = (next >>> 24) & 0xff;
    }

    // Compact the encoded buffer in one linear pass, excising every [drawnStart, drawnEnd).
    let writeAt: number = drawnSpans[1]!;
    let readAt: number = drawnSpans[2]!;
    for (let i: number = 3; i < drawnSpans.length; i += 3) {
      const spanStart: number = drawnSpans[i + 1]!;
      const spanEnd: number = drawnSpans[i + 2]!;
      if (spanStart > readAt) {
        buf.copyWithin(writeAt, readAt, spanStart);
        writeAt += spanStart - readAt;
      }
      readAt = spanEnd;
    }
    if (state.len > readAt) {
      buf.copyWithin(writeAt, readAt, state.len);
      writeAt += state.len - readAt;
    }
    const structural: string = AutoMovieGeometryPicture.digestAutoMovieBytes(
      buf.subarray(0, writeAt),
    );
    return { digest, structure: structural };
  } finally {
    if (!reentrant) bufferInUse = false;
  }
}

function reserve(state: IEncodeState, extra: number): void {
  const needed: number = state.len + extra;
  if (needed <= state.buf.length) return;
  let next: number = state.buf.length * 2;
  while (next < needed) next *= 2;
  const grown: Uint8Array = new Uint8Array(next);
  grown.set(state.buf.subarray(0, state.len), 0);
  state.buf = grown;
  if (!state.reentrant) sharedBuffer = grown;
}

function sortKeys(keys: string[]): void {
  const n: number = keys.length;
  if (n <= 1) return;
  if (n <= 8) {
    for (let i: number = 1; i < n; ++i) {
      const key: string = keys[i]!;
      let j: number = i - 1;
      if (keys[j]! <= key) continue;
      while (j >= 0 && keys[j]! > key) {
        keys[j + 1] = keys[j]!;
        --j;
      }
      keys[j + 1] = key;
    }
    return;
  }
  keys.sort();
}

function writeString(state: IEncodeState, text: string): void {
  const n: number = text.length;
  reserve(state, 4 + n * 3);
  const buf: Uint8Array = state.buf;
  const countPos: number = state.len;
  let len: number = countPos + 4;
  const start: number = len;
  let i: number = 0;
  while (i < n) {
    const c: number = text.charCodeAt(i);
    if (c >= 0x80) break;
    buf[len++] = c;
    ++i;
  }
  for (; i < n; ++i) {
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
  state.len = len;
  const byteLen: number = len - start;
  buf[countPos] = byteLen & 0xff;
  buf[countPos + 1] = (byteLen >>> 8) & 0xff;
  buf[countPos + 2] = (byteLen >>> 16) & 0xff;
  buf[countPos + 3] = (byteLen >>> 24) & 0xff;
}

function writeObject(
  state: IEncodeState,
  obj: Record<string, unknown>,
  trackDrawn: boolean,
): void {
  const keys: string[] = Object.keys(obj);
  sortKeys(keys);
  reserve(state, 5);
  state.buf[state.len++] = TAG_OBJECT;
  const countPos: number = state.len;
  state.len += 4;
  let count: number = 0;
  const spans: number[] | null = trackDrawn ? state.drawnSpans : null;
  for (let i: number = 0; i < keys.length; ++i) {
    const k: string = keys[i]!;
    if (k === "location") continue;
    const v: unknown = obj[k];
    if (v === undefined) continue;
    ++count;
    if (spans !== null && k === "drawn") {
      const drawnStart: number = state.len;
      writeString(state, k);
      writeValue(state, v);
      spans.push(countPos, drawnStart, state.len);
    } else {
      writeString(state, k);
      writeValue(state, v);
    }
  }
  const buf: Uint8Array = state.buf;
  buf[countPos] = count & 0xff;
  buf[countPos + 1] = (count >>> 8) & 0xff;
  buf[countPos + 2] = (count >>> 16) & 0xff;
  buf[countPos + 3] = (count >>> 24) & 0xff;
}

function writeValue(state: IEncodeState, value: unknown): void {
  if (value === null) {
    reserve(state, 1);
    state.buf[state.len++] = TAG_NULL;
    return;
  }
  const kind: string = typeof value;
  if (kind === "number") {
    const num: number = value as number;
    F64_SCRATCH[0] = num === 0 ? 0 : num;
    reserve(state, 9);
    const buf: Uint8Array = state.buf;
    let len: number = state.len;
    buf[len++] = TAG_NUMBER;
    buf[len++] = F64_BYTES[0]!;
    buf[len++] = F64_BYTES[1]!;
    buf[len++] = F64_BYTES[2]!;
    buf[len++] = F64_BYTES[3]!;
    buf[len++] = F64_BYTES[4]!;
    buf[len++] = F64_BYTES[5]!;
    buf[len++] = F64_BYTES[6]!;
    buf[len++] = F64_BYTES[7]!;
    state.len = len;
    return;
  }
  if (kind === "string") {
    reserve(state, 1);
    state.buf[state.len++] = TAG_STRING;
    writeString(state, value as string);
    return;
  }
  if (kind === "boolean") {
    reserve(state, 1);
    state.buf[state.len++] = value ? TAG_TRUE : TAG_FALSE;
    return;
  }
  if (Array.isArray(value)) {
    const n: number = value.length;
    reserve(state, 5);
    const buf: Uint8Array = state.buf;
    let len: number = state.len;
    buf[len++] = TAG_ARRAY;
    buf[len++] = n & 0xff;
    buf[len++] = (n >>> 8) & 0xff;
    buf[len++] = (n >>> 16) & 0xff;
    buf[len++] = (n >>> 24) & 0xff;
    state.len = len;
    for (let i: number = 0; i < n; ++i) writeValue(state, value[i]);
    return;
  }
  if (ArrayBuffer.isView(value)) {
    if (value instanceof Float64Array || value instanceof Uint32Array) {
      const tag: number = value instanceof Float64Array ? TAG_F64 : TAG_U32;
      const n: number = value.length;
      const byteLength: number = value.byteLength;
      reserve(state, 5 + byteLength);
      const buf: Uint8Array = state.buf;
      let len: number = state.len;
      buf[len++] = tag;
      buf[len++] = n & 0xff;
      buf[len++] = (n >>> 8) & 0xff;
      buf[len++] = (n >>> 16) & 0xff;
      buf[len++] = (n >>> 24) & 0xff;
      buf.set(new Uint8Array(value.buffer, value.byteOffset, byteLength), len);
      state.len = len + byteLength;
      return;
    }
  }
  writeObject(state, value as Record<string, unknown>, false);
}

function encodeRoot(state: IEncodeState, rig: IAutoMovieRig): void {
  const record = rig as unknown as Record<string, unknown>;
  const keys: string[] = Object.keys(record);
  sortKeys(keys);
  reserve(state, 5);
  state.buf[state.len++] = TAG_OBJECT;
  const countPos: number = state.len;
  state.len += 4;
  let count: number = 0;
  const trackLinks: boolean = state.drawnSpans !== null;
  for (let i: number = 0; i < keys.length; ++i) {
    const k: string = keys[i]!;
    if (k === "location") continue;
    const v: unknown = record[k];
    if (v === undefined) continue;
    ++count;
    writeString(state, k);
    if (trackLinks && k === "links" && Array.isArray(v)) {
      const n: number = v.length;
      reserve(state, 5);
      const buf: Uint8Array = state.buf;
      let len: number = state.len;
      buf[len++] = TAG_ARRAY;
      buf[len++] = n & 0xff;
      buf[len++] = (n >>> 8) & 0xff;
      buf[len++] = (n >>> 16) & 0xff;
      buf[len++] = (n >>> 24) & 0xff;
      state.len = len;
      for (let j: number = 0; j < n; ++j)
        writeObject(state, v[j] as Record<string, unknown>, true);
    } else {
      writeValue(state, v);
    }
  }
  const buf: Uint8Array = state.buf;
  buf[countPos] = count & 0xff;
  buf[countPos + 1] = (count >>> 8) & 0xff;
  buf[countPos + 2] = (count >>> 16) & 0xff;
  buf[countPos + 3] = (count >>> 24) & 0xff;
}
