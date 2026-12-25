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
  if (a instanceof ArrayBuffer || b instanceof ArrayBuffer) {
    if (!(a instanceof ArrayBuffer && b instanceof ArrayBuffer)) return false;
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

function sameBytes(a: Uint8Array, b: Uint8Array): boolean {
  if (a.byteLength !== b.byteLength) return false;
  for (let i: number = 0; i < a.byteLength; ++i)
    if (a[i] !== b[i]) return false;
  return true;
}
