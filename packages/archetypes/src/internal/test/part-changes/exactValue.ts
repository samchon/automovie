/**
 * Lossless structural equality for exact products and findings.
 *
 * Numbers compare with `Object.is`, so signed zero and NaN are distinct/exact. Own keys
 * are compared, so a missing key differs from an explicit `undefined`. Arrays compare by
 * length and element, and typed arrays by constructor and bytes.
 */
export function sameExact(a: unknown, b: unknown): boolean {
  if (Object.is(a, b)) return true;
  if (typeof a !== "object" || typeof b !== "object" || a === null || b === null) return false;
  if (ArrayBuffer.isView(a) || ArrayBuffer.isView(b)) {
    if (!ArrayBuffer.isView(a) || !ArrayBuffer.isView(b)) return false;
    if (a.constructor !== b.constructor || a.byteLength !== b.byteLength) return false;
    const left = new Uint8Array(a.buffer, a.byteOffset, a.byteLength);
    const right = new Uint8Array(b.buffer, b.byteOffset, b.byteLength);
    for (let i = 0; i < left.length; ++i) if (left[i] !== right[i]) return false;
    return true;
  }
  if (Array.isArray(a) !== Array.isArray(b)) return false;
  const leftKeys = Object.keys(a);
  const rightKeys = Object.keys(b);
  if (leftKeys.length !== rightKeys.length) return false;
  for (const key of leftKeys) {
    if (!Object.hasOwn(b, key)) return false;
    if (!sameExact((a as Record<string, unknown>)[key], (b as Record<string, unknown>)[key])) return false;
  }
  return true;
}

/** Show a value for a diagnostic without losing signed zero or undefined. */
export function showExact(value: unknown): string {
  if (typeof value === "number") return Object.is(value, -0) ? "-0" : String(value);
  if (value === undefined) return "undefined";
  if (Array.isArray(value)) return `[${value.map(showExact).join(",")}]`;
  if (typeof value === "object" && value !== null) {
    return `{${Object.keys(value).map((key) =>
      `${JSON.stringify(key)}:${showExact((value as Record<string, unknown>)[key])}`).join(",")}}`;
  }
  return JSON.stringify(value) ?? String(value);
}
