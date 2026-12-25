/**
 * Exact structural equality over canonical plain compiler values.
 *
 * Preserves `-0` vs `+0`, `NaN` equality, exact binary view constructor and
 * byte equality, exact map key/value order, and sparse array holes.
 */
export function samePlainValue(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (a === null || b === null || typeof a !== "object" || typeof b !== "object")
    return false;
  if (isArrayBuffer(a) || isArrayBuffer(b)) {
    if (!(isArrayBuffer(a) && isArrayBuffer(b))) return false;
    return sameBytes(new Uint8Array(a), new Uint8Array(b));
  }
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b)) return false;
    const brandA: string | null = viewBrand(a);
    const brandB: string | null = viewBrand(b);
    if (brandA === null || brandA !== brandB || a.byteLength !== b.byteLength)
      return false;
    if (brandA === "Float32Array") {
      const fa = new Float32Array(a.buffer, a.byteOffset, a.byteLength >>> 2);
      const fb = new Float32Array(b.buffer, b.byteOffset, b.byteLength >>> 2);
      for (let i: number = 0; i < fa.length; ++i)
        if (!Object.is(fa[i], fb[i])) return false;
      return true;
    }
    if (brandA === "Float64Array") {
      const fa = new Float64Array(a.buffer, a.byteOffset, a.byteLength >>> 3);
      const fb = new Float64Array(b.buffer, b.byteOffset, b.byteLength >>> 3);
      for (let i: number = 0; i < fa.length; ++i)
        if (!Object.is(fa[i], fb[i])) return false;
      return true;
    }
    if (brandA === "Float16Array")
      return sameFloat16(
        new DataView(a.buffer, a.byteOffset, a.byteLength),
        new DataView(b.buffer, b.byteOffset, b.byteLength),
      );
    return sameBytes(
      new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
      new Uint8Array(b.buffer, b.byteOffset, b.byteLength),
    );
  }
  if (isMap(a) || isMap(b)) {
    if (!(isMap(a) && isMap(b)) || readMapSize(a) !== readMapSize(b))
      return false;
    const itA = MAP_ENTRIES.call(a);
    const itB = MAP_ENTRIES.call(b);
    for (;;) {
      const nextA = itA.next();
      const nextB = itB.next();
      if (nextA.done) return Boolean(nextB.done);
      if (nextB.done) return false;
      if (
        !samePlainValue(nextA.value[0], nextB.value[0]) ||
        !samePlainValue(nextA.value[1], nextB.value[1])
      )
        return false;
    }
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length)
      return false;
    for (let i: number = 0; i < a.length; ++i) {
      const hasA: boolean = Object.hasOwn(a, i);
      if (hasA !== Object.hasOwn(b, i)) return false;
      if (hasA && !samePlainValue(a[i], b[i])) return false;
    }
    return true;
  }
  const keysA: readonly string[] = Object.keys(a);
  const keysB: readonly string[] = Object.keys(b);
  if (keysA.length !== keysB.length) return false;
  const recA = a as Readonly<Record<string, unknown>>;
  const recB = b as Readonly<Record<string, unknown>>;
  for (let i: number = 0; i < keysA.length; ++i) {
    const key: string = keysA[i]!;
    if (!Object.hasOwn(recB, key) || !samePlainValue(recA[key], recB[key]))
      return false;
  }
  return true;
}

const ARRAY_BUFFER_BYTE_LENGTH: (() => number) | undefined =
  Object.getOwnPropertyDescriptor(ArrayBuffer.prototype, "byteLength")?.get;
const TYPED_ARRAY_PROTO: object = Object.getPrototypeOf(Uint8Array.prototype);
const TYPED_ARRAY_TAG: (() => string | undefined) | undefined =
  Object.getOwnPropertyDescriptor(TYPED_ARRAY_PROTO, Symbol.toStringTag)?.get;
const DATA_VIEW_BUFFER: (() => ArrayBufferLike) | undefined =
  Object.getOwnPropertyDescriptor(DataView.prototype, "buffer")?.get;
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
