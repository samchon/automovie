/**
 * Compare two material records structurally, independent of property order.
 *
 * Overlay and pattern arrays retain order. An `undefined` record member counts
 * as absent, as JSON serialization drops it, so `{ a: undefined }` equals `{}`.
 * Primitive values compare with `===`.
 */
export function sameRenderMaterialRecord(
  left: unknown,
  right: unknown,
): boolean {
  if (left === right) return true;
  if (
    left === null || right === null ||
    typeof left !== "object" || typeof right !== "object"
  ) return false;
  if (Array.isArray(left)) {
    if (!Array.isArray(right) || left.length !== right.length) return false;
    for (let i: number = 0; i < left.length; ++i)
      if (!sameRenderMaterialRecord(left[i], right[i])) return false;
    return true;
  }
  if (Array.isArray(right)) return false;
  const a = left as Record<string, unknown>;
  const b = right as Record<string, unknown>;
  let remaining: number = 0;
  for (const key of Object.keys(a)) {
    const value: unknown = a[key];
    if (value === undefined) continue;
    if (!Object.hasOwn(b, key) || !sameRenderMaterialRecord(value, b[key])) return false;
    ++remaining;
  }
  for (const key of Object.keys(b))
    if (b[key] !== undefined && --remaining < 0) return false;
  return remaining === 0;
}
