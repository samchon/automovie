import { xpbdSnapshotNegativeZero } from "./xpbdSnapshotNegativeZero";

/** Encode a negative zero with the reserved snapshot marker. */
export function replaceXpbdSnapshotJsonValue(
  _key: string,
  value: unknown,
): unknown {
  return Object.is(value, -0) ? xpbdSnapshotNegativeZero : value;
}
