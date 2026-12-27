import { findLoftInterval } from "./findLoftInterval";

/** Read the value beside a key, evenly between two rising keys and at the nearest one beyond them. */
export function readLoftTable(
  keys: Float64Array,
  values: Float64Array,
  key: number,
): number {
  const at: number = findLoftInterval(keys, key);
  const share: number = Math.max(
    0,
    Math.min(1, (key - keys[at]!) / (keys[at + 1]! - keys[at]! || 1)),
  );
  return values[at]! + share * (values[at + 1]! - values[at]!);
}
