import type {
  IAutoMovieCompilerLocation,
  IAutoMovieDeclaration,
} from "@automovie/interface";

import type { IRoot } from "./IRoot";

/**
 * Exact structural and source-location equality check between an incoming
 * declaration and an existing clean `IRoot` snapshot.
 *
 * Returns `true` only when `snapshotRoot` is guaranteed to produce an identical
 * `IRoot` with zero errors and zero soft findings — preserving `-0` vs `+0`,
 * binary view constructors and visible bytes, map keys/values, and every
 * separated source `location`. On any mismatch, cycle, non-scalar map key,
 * detached buffer, or non-plain object, returns `false` so `stage` falls back
 * to `snapshotRoot` for full validation and diagnostics.
 */
export function matchesRoot(
  existing: IRoot,
  candidate: IAutoMovieDeclaration,
): boolean {
  if (
    !existing.clean ||
    existing.node.type !== candidate.type ||
    existing.node.id !== candidate.id
  )
    return false;
  const active: Set<object> = new Set();
  const { locations } = existing;

  function match(raw: unknown, saved: unknown, depth: number): boolean {
    if (raw === null || typeof raw !== "object") return Object.is(raw, saved);
    if (saved === null || typeof saved !== "object") return false;
    if (isArrayBuffer(raw) || isArrayBuffer(saved)) {
      if (!(isArrayBuffer(raw) && isArrayBuffer(saved)))
        return false;
      try {
        if (isDetachedArrayBuffer(raw)) return false;
        return sameBytes(new Uint8Array(raw), new Uint8Array(saved));
      } catch {
        return false;
      }
    }
    if (ArrayBuffer.isView(raw) || ArrayBuffer.isView(saved)) {
      if (!ArrayBuffer.isView(raw) || !ArrayBuffer.isView(saved)) return false;
      const rawBrand: string | null = viewBrand(raw);
      const savedBrand: string | null = viewBrand(saved);
      if (rawBrand === null || rawBrand !== savedBrand) return false;
      try {
        const rawBuffer: ArrayBufferLike = readViewBuffer(raw);
        if (isDetachedArrayBuffer(rawBuffer)) return false;
        const rawSlice = readViewSlice(raw);
        const savedSlice = readViewSlice(saved);
        if (rawSlice.byteLength !== savedSlice.byteLength) return false;
        if (rawBrand === "Float32Array") {
          const a = new Float32Array(
            rawSlice.buffer,
            rawSlice.byteOffset,
            rawSlice.byteLength >>> 2,
          );
          const b = new Float32Array(
            savedSlice.buffer,
            savedSlice.byteOffset,
            savedSlice.byteLength >>> 2,
          );
          for (let i: number = 0; i < a.length; ++i)
            if (!Object.is(a[i], b[i])) return false;
          return true;
        }
        if (rawBrand === "Float64Array") {
          const a = new Float64Array(
            rawSlice.buffer,
            rawSlice.byteOffset,
            rawSlice.byteLength >>> 3,
          );
          const b = new Float64Array(
            savedSlice.buffer,
            savedSlice.byteOffset,
            savedSlice.byteLength >>> 3,
          );
          for (let i: number = 0; i < a.length; ++i)
            if (!Object.is(a[i], b[i])) return false;
          return true;
        }
        if (rawBrand === "Float16Array")
          return sameFloat16(
            new DataView(rawSlice.buffer, rawSlice.byteOffset, rawSlice.byteLength),
            new DataView(savedSlice.buffer, savedSlice.byteOffset, savedSlice.byteLength),
          );
        return sameBytes(
          new Uint8Array(rawSlice.buffer, rawSlice.byteOffset, rawSlice.byteLength),
          new Uint8Array(savedSlice.buffer, savedSlice.byteOffset, savedSlice.byteLength),
        );
      } catch {
        return false;
      }
    }
    if (active.has(raw)) return false;
    active.add(raw);
    try {
      if (isMap(raw) || isMap(saved)) {
        if (
          !(isMap(raw) && isMap(saved)) ||
          readMapSize(raw) !== readMapSize(saved) ||
          existing.reorderedMap
        )
          return false;
        const itRaw = MAP_ENTRIES.call(raw);
        const itSaved = MAP_ENTRIES.call(saved);
        for (;;) {
          const nextRaw = itRaw.next();
          const nextSaved = itSaved.next();
          if (nextRaw.done) return Boolean(nextSaved.done);
          if (nextSaved.done) return false;
          const [rawKey, rawValue] = nextRaw.value;
          const [savedKey, savedValue] = nextSaved.value;
          // Non-scalar keys (including path arrays) and -0 fall back to `snapshotRoot`
          // for exact comparability, duplicate-path, and signed-zero validation.
          if (
            (rawKey !== null && typeof rawKey === "object") ||
            typeof rawKey === "function" ||
            typeof rawKey === "symbol" ||
            Object.is(rawKey, -0)
          )
            return false;
          if (!Object.is(rawKey, savedKey)) return false;
          if (!match(rawValue, savedValue, depth + 1)) return false;
        }
      }
      if (Array.isArray(raw) || Array.isArray(saved)) {
        if (!Array.isArray(raw) || !Array.isArray(saved) || raw.length !== saved.length)
          return false;
        for (let i: number = 0; i < raw.length; ++i) {
          const hasRaw: boolean = Object.hasOwn(raw, i);
          if (hasRaw !== Object.hasOwn(saved, i)) return false;
          if (hasRaw && !match(raw[i], saved[i], depth + 1)) return false;
        }
        return true;
      }
      const proto: unknown = Object.getPrototypeOf(raw);
      if (proto !== null && proto !== Object.prototype) return false;
      const rawRec = raw as Readonly<Record<string, unknown>>;
      const savedRec = saved as Readonly<Record<string, unknown>>;
      const savedLoc: IAutoMovieCompilerLocation | undefined = locations.get(saved);
      const rawLoc: unknown = rawRec.location;
      const located: boolean =
        rawLoc !== null &&
        typeof rawLoc === "object" &&
        "file" in rawLoc &&
        "line" in rawLoc &&
        "column" in rawLoc;
      if (savedLoc !== undefined) {
        if (!located) return false;
        const loc = rawLoc as IAutoMovieCompilerLocation;
        if (
          loc.file !== savedLoc.file ||
          loc.line !== savedLoc.line ||
          loc.column !== savedLoc.column
        )
          return false;
      } else if (Object.hasOwn(rawRec, "location")) {
        if (located || (depth === 0 && rawLoc !== undefined)) return false;
      }
      const skipLocation: boolean =
        located || rawLoc === undefined || depth === 0;
      const rawKeys: readonly string[] = Object.keys(rawRec);
      const savedKeys: readonly string[] = Object.keys(savedRec);
      let expectedCount: number = rawKeys.length;
      if (skipLocation && Object.hasOwn(rawRec, "location")) --expectedCount;
      if (expectedCount !== savedKeys.length) return false;
      for (let i: number = 0; i < rawKeys.length; ++i) {
        const key: string = rawKeys[i]!;
        if (key === "location" && skipLocation) continue;
        if (!Object.hasOwn(savedRec, key)) return false;
        if (!match(rawRec[key], savedRec[key], depth + 1)) return false;
      }
      return true;
    } finally {
      active.delete(raw);
    }
  }

  return match(candidate, existing.node.data, 0);
}

const ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")?.get;
const ARRAY_BUFFER_DETACHED: (() => boolean) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "detached")?.get;
const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_TAG: (() => string | undefined) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, Symbol.toStringTag)?.get;
const TYPED_ARRAY_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "buffer")?.get;
const TYPED_ARRAY_BYTE_OFFSET: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteOffset")?.get;
const TYPED_ARRAY_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, "byteLength")?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;
const DATA_VIEW_BYTE_OFFSET: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "byteOffset")?.get;
const DATA_VIEW_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "byteLength")?.get;
const MAP_SIZE: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(Map.prototype, "size")?.get;
const MAP_ENTRIES: (this: Map<unknown, unknown>) => IterableIterator<[unknown, unknown]> =
  Map.prototype.entries;

function viewBrand(view: ArrayBufferView): string | null {
  if (TYPED_ARRAY_TAG !== undefined) {
    const tag: string | undefined = TYPED_ARRAY_TAG.call(view);
    if (tag !== undefined) return tag;
  }
  if (DATA_VIEW_BUFFER !== undefined) {
    try {
      DATA_VIEW_BUFFER.call(view);
      return "DataView";
    } catch {
      return null;
    }
  }
  return null;
}

function isMap(value: unknown): value is Map<unknown, unknown> {
  if (value === null || typeof value !== "object") return false;
  if (MAP_SIZE === undefined) return value instanceof Map;
  try {
    MAP_SIZE.call(value);
    return true;
  } catch {
    return false;
  }
}

function readMapSize(map: Map<unknown, unknown>): number {
  return MAP_SIZE !== undefined ? MAP_SIZE.call(map) : map.size;
}

function readViewBuffer(view: ArrayBufferView): ArrayBufferLike {
  if (DATA_VIEW_BUFFER !== undefined) {
    try {
      return DATA_VIEW_BUFFER.call(view);
    } catch {
      // Not a DataView; fall through to %TypedArray%.prototype.buffer.
    }
  }
  if (TYPED_ARRAY_BUFFER !== undefined) return TYPED_ARRAY_BUFFER.call(view);
  return view.buffer;
}

function readViewSlice(view: ArrayBufferView): {
  readonly buffer: ArrayBufferLike;
  readonly byteOffset: number;
  readonly byteLength: number;
} {
  if (
    DATA_VIEW_BUFFER !== undefined &&
    DATA_VIEW_BYTE_OFFSET !== undefined &&
    DATA_VIEW_BYTE_LENGTH !== undefined
  ) {
    try {
      const buffer: ArrayBufferLike = DATA_VIEW_BUFFER.call(view);
      return {
        buffer,
        byteOffset: DATA_VIEW_BYTE_OFFSET.call(view),
        byteLength: DATA_VIEW_BYTE_LENGTH.call(view),
      };
    } catch {
      // Not a DataView; fall through to %TypedArray% getters.
    }
  }
  if (
    TYPED_ARRAY_BUFFER !== undefined &&
    TYPED_ARRAY_BYTE_OFFSET !== undefined &&
    TYPED_ARRAY_BYTE_LENGTH !== undefined
  )
    return {
      buffer: TYPED_ARRAY_BUFFER.call(view),
      byteOffset: TYPED_ARRAY_BYTE_OFFSET.call(view),
      byteLength: TYPED_ARRAY_BYTE_LENGTH.call(view),
    };
  return {
    buffer: view.buffer,
    byteOffset: view.byteOffset,
    byteLength: view.byteLength,
  };
}

function isArrayBuffer(value: unknown): value is ArrayBuffer {
  if (value === null || typeof value !== "object") return false;
  if (ARRAY_BUFFER_BYTE_LENGTH === undefined)
    return Object.prototype.toString.call(value) === "[object ArrayBuffer]";
  try {
    ARRAY_BUFFER_BYTE_LENGTH.call(value);
    return true;
  } catch {
    return false;
  }
}

function isDetachedArrayBuffer(buffer: ArrayBufferLike): boolean {
  if (!isArrayBuffer(buffer)) return false;
  if (ARRAY_BUFFER_DETACHED !== undefined)
    return Boolean(ARRAY_BUFFER_DETACHED.call(buffer));
  try {
    new Uint8Array(buffer, 0, 0);
    return false;
  } catch {
    return true;
  }
}

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  for (let i: number = 0; i < a.byteLength; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}

/** Compare Float16Array views with canonical NaN equality matching `PLAIN_BUFFERS.ts`. */
function sameFloat16(a: DataView, b: DataView): boolean {
  for (let at: number = 0; at < a.byteLength; at += 2) {
    let ua: number = a.getUint16(at, true);
    let ub: number = b.getUint16(at, true);
    if ((ua & 0x7fff) > 0x7c00) ua = 0x7e00;
    if ((ub & 0x7fff) > 0x7c00) ub = 0x7e00;
    if (ua !== ub) return false;
  }
  return true;
}
