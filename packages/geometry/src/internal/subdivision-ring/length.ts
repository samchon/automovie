import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/*
 * The Euclidean length.
 */
export function length(a: readonly number[]): number {
  return hypotBinary64(a[0]!, a[1]!, a[2]!);
}
