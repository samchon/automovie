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
    if (
      !ArrayBuffer.isView(a) ||
      !ArrayBuffer.isView(b) ||
      a.constructor !== b.constructor ||
      a.byteLength !== b.byteLength
    )
      return false;
    if (a instanceof Float32Array && b instanceof Float32Array) {
      for (let i: number = 0; i < a.length; ++i)
        if (!Object.is(a[i], b[i])) return false;
      return true;
    }
    if (a instanceof Float64Array && b instanceof Float64Array) {
      for (let i: number = 0; i < a.length; ++i)
        if (!Object.is(a[i], b[i])) return false;
      return true;
    }
    if (a.constructor.name === "Float16Array")
      return sameFloat16(
        new DataView(a.buffer, a.byteOffset, a.byteLength),
        new DataView(b.buffer, b.byteOffset, b.byteLength),
      );
    return sameBytes(
      new Uint8Array(a.buffer, a.byteOffset, a.byteLength),
      new Uint8Array(b.buffer, b.byteOffset, b.byteLength),
    );
  }
  if (a instanceof Map || b instanceof Map) {
    if (!(a instanceof Map && b instanceof Map) || a.size !== b.size)
      return false;
    const itA = a.entries();
    const itB = b.entries();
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
