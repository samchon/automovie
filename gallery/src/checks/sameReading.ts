/** Exact structural equality: numbers by bits, so -0 and 0 differ. */
export function sameReading(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b) || a.constructor !== b.constructor) return false;
    const x = a as unknown as ArrayLike<unknown>;
    const y = b as unknown as ArrayLike<unknown>;
    if (x.length !== y.length) return false;
    for (let k: number = 0; k < x.length; ++k) if (!Object.is(x[k], y[k])) return false;
    return true;
  }
  if (Array.isArray(a) || Array.isArray(b)) {
    if (!Array.isArray(a) || !Array.isArray(b) || a.length !== b.length) return false;
    for (let k: number = 0; k < a.length; ++k) {
      const hasA: boolean = Object.hasOwn(a, k);
      const hasB: boolean = Object.hasOwn(b, k);
      if (hasA !== hasB || (hasA && !sameReading(a[k], b[k]))) return false;
    }
    return true;
  }
  const keys: string[] = Object.keys(a);
  if (keys.length !== Object.keys(b).length) return false;
  for (const key of keys)
    if (!Object.hasOwn(b, key) ||
        !sameReading((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) return false;
  return true;
}
