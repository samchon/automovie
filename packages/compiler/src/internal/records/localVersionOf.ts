import { AutoMovieGeometryPlainContentOperations } from "@automovie/geometry";

import type { IKept } from "./IKept";
import type { IStore } from "./IStore";

const FLOAT_BUF: ArrayBuffer = new ArrayBuffer(8);
const FLOAT_F64: Float64Array = new Float64Array(FLOAT_BUF);
const FLOAT_U32: Uint32Array = new Uint32Array(FLOAT_BUF);

const SEED_0: number = 0x243f6a88 | 0;
const SEED_1: number = 0x85a308d3 | 0;
const SEED_2: number = 0x13198a2e | 0;
const SEED_3: number = 0x03707344 | 0;

const TAG_NULL: number = 1;
const TAG_UNDEFINED: number = 2;
const TAG_FALSE: number = 3;
const TAG_TRUE: number = 4;
const TAG_WHOLE: number = 5;
const TAG_NUMBER: number = 6;
const TAG_STRING: number = 7;
const TAG_BIGINT: number = 8;
const TAG_HOLE: number = 9;
const TAG_ARRAY: number = 10;
const TAG_RECORD: number = 11;
const TAG_MAP: number = 12;
const TAG_BUFFER: number = 13;
const TAG_SUBTREE: number = 14;
const TAG_KEPT_ID: number = 15;
const TAG_KEPT_HASH: number = 16;

const MAX_INLINE_SCALAR_KEY: number = 64;
const FEW_KEYS: number = 24;
const WHOLE_LIMIT: number = 0x10000000;
const MIN_MEMO_NODES: number = 8;

/**
 * Compute a fast session-local structural record version with Salsa-style `kept.id`
 * interning and Merkle subtree memoization for immutable/projected objects.
 *
 * Used only when a session has no shared store, archive, trial meter, or per-input
 * plan overrides. Every nested object hashes to an independent 128-bit Merkle tuple
 * so cached immutable/projected subtrees produce the exact same hash as fresh clones.
 * Kept answers resolve in O(1) via `kept.localHash` or `kept.id` without encoding or
 * indexing parts.
 */
export function localVersionOf(
  value: unknown,
  store: IStore,
  projected?: Pick<ReadonlySet<object>, "has">,
): string {
  if (value === null) return "null";
  switch (typeof value) {
    case "undefined":
      return "undefined";
    case "boolean":
      return `boolean:${value}`;
    case "number":
      return Object.is(value, -0) ? "number:-0" : `number:${value}`;
    case "bigint": {
      const text: string = String(value);
      return text.length > MAX_INLINE_SCALAR_KEY
        ? `s:b:${hashScalar(TAG_BIGINT, text)}`
        : `bigint:${text}`;
    }
    case "string":
      return value.length > MAX_INLINE_SCALAR_KEY
        ? `s:t:${hashScalar(TAG_STRING, value)}`
        : `string:${value}`;
    case "object":
      return hashRootObject(value, store, projected);
    case "function":
    case "symbol":
    default:
      throw new TypeError(
        "A compiler value cannot retain a function or symbol",
      );
  }
}

function hashScalar(tag: number, text: string): string {
  let s0: number = SEED_0;
  let s1: number = SEED_1;
  let s2: number = SEED_2;
  let s3: number = SEED_3;
  const mix = (word: number): void => {
    s0 = Math.imul(s0 ^ word, 0x85ebca6b) | 0;
    s0 = (s0 << 13) | (s0 >>> 19);
    s1 = Math.imul((s1 + s0) ^ word, 0xc2b2ae35) | 0;
    s1 = (s1 << 15) | (s1 >>> 17);
    s2 = Math.imul((s2 ^ s1) + word, 0x27d4eb2f) | 0;
    s2 = (s2 << 11) | (s2 >>> 21);
    s3 = Math.imul((s3 + s2) ^ s0, 0x165667b1) | 0;
    s3 = (s3 << 17) | (s3 >>> 15);
  };
  mix(tag);
  mix(text.length);
  const len: number = text.length;
  let i: number = 0;
  for (; i + 1 < len; i += 2) {
    mix(text.charCodeAt(i) | (text.charCodeAt(i + 1) << 16));
  }
  if (i < len) mix(text.charCodeAt(i));
  return formatHex4(finalize(s0, s1, s2, s3));
}

function hashRootObject(
  root: object,
  store: IStore,
  projected?: Pick<ReadonlySet<object>, "has">,
): string {
  if (store.handles.has(root)) throw new Error("A handle escaped its owner");
  const kept: IKept | undefined = store.kept.get(root);
  if (kept !== undefined) {
    return kept.localHash !== undefined
      ? `s:${kept.localHash}`
      : `s:k:${kept.id}`;
  }
  const cached: readonly [number, number, number, number] | undefined =
    store.localHashes?.get(root);
  if (cached !== undefined) {
    const hash: string = `h:${formatHex4(cached)}`;
    if (store.requests > 0) {
      (store.activeLocalHashes ??= new Map()).set(root, hash);
    }
    return `s:${hash}`;
  }

  let s0: number = SEED_0;
  let s1: number = SEED_1;
  let s2: number = SEED_2;
  let s3: number = SEED_3;
  let out0: number = 0;
  let out1: number = 0;
  let out2: number = 0;
  let out3: number = 0;
  let visited: number = 0;
  const active: Set<object> = new Set();
  let localHashes: WeakMap<object, readonly [number, number, number, number]> | undefined =
    store.localHashes;

  function finalizeInto(): void {
    let h0: number = (s0 ^ s2) | 0;
    let h1: number = (s1 ^ s3) | 0;
    h0 = Math.imul(h0 ^ (h0 >>> 16), 0x85ebca6b) | 0;
    h1 = Math.imul(h1 ^ (h1 >>> 16), 0xc2b2ae35) | 0;
    let h2: number = Math.imul((s2 + h0) ^ (s2 >>> 13), 0x27d4eb2f) | 0;
    let h3: number = Math.imul((s3 + h1) ^ (s3 >>> 13), 0x165667b1) | 0;
    out0 = (h0 ^ (h0 >>> 16) ^ h3) >>> 0;
    out1 = (h1 ^ (h1 >>> 16) ^ h2) >>> 0;
    out2 = (h2 ^ (h2 >>> 16) ^ out0) >>> 0;
    out3 = (h3 ^ (h3 >>> 16) ^ out1) >>> 0;
  }

  function mix(word: number): void {
    s0 = Math.imul(s0 ^ word, 0x85ebca6b) | 0;
    s0 = (s0 << 13) | (s0 >>> 19);
    s1 = Math.imul((s1 + s0) ^ word, 0xc2b2ae35) | 0;
    s1 = (s1 << 15) | (s1 >>> 17);
    s2 = Math.imul((s2 ^ s1) + word, 0x27d4eb2f) | 0;
    s2 = (s2 << 11) | (s2 >>> 21);
    s3 = Math.imul((s3 + s2) ^ s0, 0x165667b1) | 0;
    s3 = (s3 << 17) | (s3 >>> 15);
  }

  function mixString(text: string): void {
    const len: number = text.length;
    mix(len);
    let i: number = 0;
    for (; i + 1 < len; i += 2) {
      mix(text.charCodeAt(i) | (text.charCodeAt(i + 1) << 16));
    }
    if (i < len) mix(text.charCodeAt(i));
  }

  function mixNumber(item: number): void {
    if (item >>> 0 === item && item < WHOLE_LIMIT && !Object.is(item, -0)) {
      mix(TAG_WHOLE);
      mix(item);
      return;
    }
    mix(TAG_NUMBER);
    if (item !== item) {
      mix(0);
      mix(0x7ff80000);
      return;
    }
    FLOAT_F64[0] = item;
    mix(FLOAT_U32[0]!);
    mix(FLOAT_U32[1]!);
  }

  function mixBuffer(data: ArrayBuffer | ArrayBufferView): void {
    const brand: string = Object.prototype.toString.call(data).slice(8, -1);
    const kind = AutoMovieGeometryPlainContentOperations.PLAIN_BUFFERS.get(brand);
    if (!kind) throw new TypeError(`Unknown buffer of plain content: ${brand}`);
    const owner: ArrayBufferLike = ArrayBuffer.isView(data) ? data.buffer : data;
    const byteOffset: number = ArrayBuffer.isView(data) ? data.byteOffset : 0;
    const byteLength: number = data.byteLength;
    const raw: Uint8Array = new Uint8Array(owner, byteOffset, byteLength);
    mix(TAG_BUFFER);
    mixString(brand);
    mix(byteLength);
    if (brand === "Float64Array") {
      if ((byteOffset & 3) === 0) {
        const words: Uint32Array = new Uint32Array(owner, byteOffset, byteLength >>> 2);
        for (let i: number = 0; i < words.length; i += 2) {
          const lo: number = words[i]!;
          const hi: number = words[i + 1]!;
          if ((hi & 0x7ff00000) === 0x7ff00000 && ((hi & 0x000fffff) !== 0 || lo !== 0)) {
            mix(0);
            mix(0x7ff80000);
          } else {
            mix(lo);
            mix(hi);
          }
        }
        return;
      }
      const view: DataView = new DataView(owner, byteOffset, byteLength);
      for (let off: number = 0; off < byteLength; off += 8) {
        const lo: number = view.getUint32(off, true);
        const hi: number = view.getUint32(off + 4, true);
        if ((hi & 0x7ff00000) === 0x7ff00000 && ((hi & 0x000fffff) !== 0 || lo !== 0)) {
          mix(0);
          mix(0x7ff80000);
        } else {
          mix(lo);
          mix(hi);
        }
      }
      return;
    }
    if (brand === "Float32Array") {
      if ((byteOffset & 3) === 0) {
        const words: Uint32Array = new Uint32Array(owner, byteOffset, byteLength >>> 2);
        for (let i: number = 0; i < words.length; ++i) {
          const word: number = words[i]!;
          if ((word & 0x7f800000) === 0x7f800000 && (word & 0x007fffff) !== 0) {
            mix(0x7fc00000);
          } else {
            mix(word);
          }
        }
        return;
      }
      const view: DataView = new DataView(owner, byteOffset, byteLength);
      for (let off: number = 0; off < byteLength; off += 4) {
        const word: number = view.getUint32(off, true);
        if ((word & 0x7f800000) === 0x7f800000 && (word & 0x007fffff) !== 0) {
          mix(0x7fc00000);
        } else {
          mix(word);
        }
      }
      return;
    }
    if (kind.settle !== undefined) {
      const copy: Uint8Array = new Uint8Array(byteLength);
      copy.set(raw);
      kind.settle(new DataView(copy.buffer), 0, byteLength);
      mixBytes(copy);
      return;
    }
    mixBytes(raw);
  }

  function mixBytes(raw: Uint8Array): void {
    const len: number = raw.length;
    let i: number = 0;
    const limit: number = len - 3;
    for (; i < limit; i += 4) {
      mix(
        raw[i]! |
          (raw[i + 1]! << 8) |
          (raw[i + 2]! << 16) |
          (raw[i + 3]! << 24),
      );
    }
    if (i < len) {
      let tail: number = 0;
      let shift: number = 0;
      for (; i < len; ++i) {
        tail |= raw[i]! << shift;
        shift += 8;
      }
      mix(tail);
    }
  }

  function hashObjectBody(item: object): void {
    ++visited;
    if (ArrayBuffer.isView(item) || item instanceof ArrayBuffer) {
      mixBuffer(item);
      return;
    }
    if (active.has(item)) throw new TypeError("Recursive plain content");
    active.add(item);
    try {
      if (Array.isArray(item)) {
        const len: number = item.length;
        mix(TAG_ARRAY);
        mix(len);
        for (let i: number = 0; i < len; ++i) {
          const el: unknown = item[i];
          if (typeof el === "number") mixNumber(el);
          else if (el !== undefined || Object.hasOwn(item, i)) write(el);
          else mix(TAG_HOLE);
        }
        return;
      }
      if (item instanceof Map) {
        mix(TAG_MAP);
        mix(item.size);
        const keys: unknown[] = [...item.keys()].sort(
          AutoMovieGeometryPlainContentOperations.comparePlainKeys,
        );
        for (let i: number = 0; i < keys.length; ++i) {
          if (
            i > 0 &&
            AutoMovieGeometryPlainContentOperations.comparePlainKeys(
              keys[i - 1],
              keys[i],
            ) === 0
          ) {
            throw new TypeError("Duplicate structural map key");
          }
          write(keys[i]);
          write(item.get(keys[i]));
        }
        return;
      }
      const prototype: unknown = Object.getPrototypeOf(item);
      if (prototype !== null && prototype !== Object.prototype) {
        throw new TypeError("Expected plain content");
      }
      mix(TAG_RECORD);
      const names: string[] = Object.keys(item);
      orderNames(names);
      mix(names.length);
      const record = item as Readonly<Record<string, unknown>>;
      for (let i: number = 0; i < names.length; ++i) {
        const name: string = names[i]!;
        mixString(name);
        write(record[name]);
      }
    } finally {
      active.delete(item);
    }
  }

  function write(item: unknown): void {
    if (item === null) {
      mix(TAG_NULL);
      return;
    }
    switch (typeof item) {
      case "undefined":
        mix(TAG_UNDEFINED);
        return;
      case "boolean":
        mix(item ? TAG_TRUE : TAG_FALSE);
        return;
      case "number":
        mixNumber(item);
        return;
      case "string":
        mix(TAG_STRING);
        mixString(item);
        return;
      case "bigint":
        mix(TAG_BIGINT);
        mixString(String(item));
        return;
      case "object":
        break;
      case "function":
      case "symbol":
      default:
        throw new TypeError(
          "A compiler value cannot retain a function or symbol",
        );
    }
    if (store.handles.has(item)) throw new Error("A handle escaped its owner");
    const childKept: IKept | undefined = store.kept.get(item);
    if (childKept !== undefined) {
      if (childKept.localHash !== undefined) {
        mix(TAG_KEPT_HASH);
        mixString(childKept.localHash);
      } else {
        mix(TAG_KEPT_ID);
        mix(childKept.id);
      }
      return;
    }
    const childCached: readonly [number, number, number, number] | undefined =
      localHashes?.get(item);
    if (childCached !== undefined) {
      mix(TAG_SUBTREE);
      mix(childCached[0]);
      mix(childCached[1]);
      mix(childCached[2]);
      mix(childCached[3]);
      return;
    }
    // Save parent lanes, hash child into an independent 128-bit Merkle tuple, then fold into parent.
    const p0: number = s0;
    const p1: number = s1;
    const p2: number = s2;
    const p3: number = s3;
    const beforeVisited: number = visited;
    s0 = SEED_0;
    s1 = SEED_1;
    s2 = SEED_2;
    s3 = SEED_3;
    hashObjectBody(item);
    finalizeInto();
    if (
      visited - beforeVisited >= MIN_MEMO_NODES &&
      (store.immutable.has(item) || projected?.has(item) === true)
    ) {
      if (localHashes === undefined) {
        localHashes = new WeakMap();
        store.localHashes = localHashes;
      }
      localHashes.set(item, [out0, out1, out2, out3]);
    }
    s0 = p0;
    s1 = p1;
    s2 = p2;
    s3 = p3;
    mix(TAG_SUBTREE);
    mix(out0);
    mix(out1);
    mix(out2);
    mix(out3);
  }

  hashObjectBody(root);
  finalizeInto();
  const tuple: readonly [number, number, number, number] = [out0, out1, out2, out3];
  if (
    visited >= MIN_MEMO_NODES &&
    (store.immutable.has(root) || projected?.has(root) === true)
  ) {
    (store.localHashes ??= new WeakMap()).set(root, tuple);
  }
  const hash: string = `h:${formatHex4(tuple)}`;
  if (store.requests > 0) {
    (store.activeLocalHashes ??= new Map()).set(root, hash);
  }
  return `s:${hash}`;
}

function finalize(
  h0: number,
  h1: number,
  h2: number,
  h3: number,
): readonly [number, number, number, number] {
  h0 = (h0 ^ h2) | 0;
  h1 = (h1 ^ h3) | 0;
  h0 = Math.imul(h0 ^ (h0 >>> 16), 0x85ebca6b) | 0;
  h1 = Math.imul(h1 ^ (h1 >>> 16), 0xc2b2ae35) | 0;
  h2 = Math.imul((h2 + h0) ^ (h2 >>> 13), 0x27d4eb2f) | 0;
  h3 = Math.imul((h3 + h1) ^ (h3 >>> 13), 0x165667b1) | 0;
  h0 = (h0 ^ (h0 >>> 16) ^ h3) >>> 0;
  h1 = (h1 ^ (h1 >>> 16) ^ h2) >>> 0;
  h2 = (h2 ^ (h2 >>> 16) ^ h0) >>> 0;
  h3 = (h3 ^ (h3 >>> 16) ^ h1) >>> 0;
  return [h0, h1, h2, h3];
}

function formatHex4(tuple: readonly [number, number, number, number]): string {
  return (
    tuple[0].toString(16).padStart(8, "0") +
    tuple[1].toString(16).padStart(8, "0") +
    tuple[2].toString(16).padStart(8, "0") +
    tuple[3].toString(16).padStart(8, "0")
  );
}

function orderNames(names: string[]): void {
  if (names.length > FEW_KEYS) {
    names.sort((a: string, b: string): number => (a < b ? -1 : 1));
    return;
  }
  for (let index: number = 1; index < names.length; ++index) {
    const name: string = names[index]!;
    let at: number = index;
    for (; at > 0; --at) {
      if (names[at - 1]! <= name) break;
      names[at] = names[at - 1]!;
    }
    names[at] = name;
  }
}
