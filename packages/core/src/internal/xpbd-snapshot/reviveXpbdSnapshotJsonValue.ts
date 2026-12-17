import { xpbdSnapshotNegativeZero } from "./xpbdSnapshotNegativeZero";

/** Restore a negative zero from the reserved snapshot marker. */
export function reviveXpbdSnapshotJsonValue(
  _key: string,
  value: unknown,
): unknown {
  return value === xpbdSnapshotNegativeZero ? -0 : value;
}
