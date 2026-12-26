/**
 * Whether anything in a declaration changes over time, so that its value at a second hangs on how
 * much time lies between its keys. Every number of that kind states a list of `keys`.
 */
export function hasCurve(value: unknown): boolean {
  if (value === null || typeof value !== "object" || ArrayBuffer.isView(value))
    return false;
  // An array inherits a keys method. Only a declared field names a curve.
  return Object.hasOwn(value, "keys") || Object.values(value).some(hasCurve);
}
