/**
 * Whether two advice responses hold the same data: equal primitives, arrays of
 * equal items in order, and records with equal members whatever their key
 * order.
 *
 * This follows `equal` in epoberezkin/fast-deep-equal 3.1.3 (MIT, `index.js`),
 * except that a member holding `undefined` equals an absent one, as the
 * serialized artifact cannot tell them apart.
 */
export function adviceValuesEqual(left: unknown, right: unknown): boolean {
  if (left === right) return true;
  if (
    typeof left !== "object" ||
    typeof right !== "object" ||
    left === null ||
    right === null
  )
    return false;
  if (Array.isArray(left) || Array.isArray(right)) {
    if (!Array.isArray(left) || !Array.isArray(right)) return false;
    if (left.length !== right.length) return false;
    for (let index: number = 0; index < left.length; ++index)
      if (!adviceValuesEqual(left[index], right[index])) return false;
    return true;
  }
  const a: Record<string, unknown> = left as Record<string, unknown>;
  const b: Record<string, unknown> = right as Record<string, unknown>;
  const keys: string[] = Object.keys(a).filter(
    (key: string): boolean => a[key] !== undefined,
  );
  if (
    keys.length !==
    Object.keys(b).filter((key: string): boolean => b[key] !== undefined).length
  )
    return false;
  for (const key of keys)
    if (
      !Object.prototype.hasOwnProperty.call(b, key) ||
      !adviceValuesEqual(a[key], b[key])
    )
      return false;
  return true;
}
