/**
 * Compare two material records structurally, independent of property order.
 *
 * Material records hold no arrays. A member whose value is `undefined` counts
 * as absent, as JSON serialization drops it, so `{ a: undefined }` equals `{}`.
 * Primitive values compare with `===`.
 */
export function sameRenderMaterialRecord(
  left: unknown,
  right: unknown,
): boolean {
  if (
    left === null ||
    right === null ||
    typeof left !== "object" ||
    typeof right !== "object"
  )
    return left === right;
  const leftRecord: Record<string, unknown> = left as Record<string, unknown>;
  const rightRecord: Record<string, unknown> = right as Record<string, unknown>;
  const keys: string[] = Object.keys(leftRecord).filter(
    (key: string): boolean => leftRecord[key] !== undefined,
  );
  if (
    keys.length !==
    Object.keys(rightRecord).filter(
      (key: string): boolean => rightRecord[key] !== undefined,
    ).length
  )
    return false;
  return keys.every((key: string): boolean =>
    sameRenderMaterialRecord(leftRecord[key], rightRecord[key]),
  );
}
