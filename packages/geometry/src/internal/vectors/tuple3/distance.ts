import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/** Return the Euclidean distance between two three-component array-like points. */
export function distance(a: ArrayLike<number>, b: ArrayLike<number>): number {
  return hypotBinary64(a[0]! - b[0]!, a[1]! - b[1]!, a[2]! - b[2]!);
}
