import { hypotBinary64 } from "../../binary64/binary64Operations/hypotBinary64";

/** Return the Euclidean length of a three-component array-like vector. */
export function norm(a: ArrayLike<number>): number {
  return hypotBinary64(a[0]!, a[1]!, a[2]!);
}
