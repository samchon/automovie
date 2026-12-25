import { hypotBinary64 } from "../binary64/binary64Operations/hypotBinary64";

/**
 * Turn the normal at `at` into its difference from another one, each taken at
 * unit length. A normal of no length counts as zero.
 */
export function subtractUnitNormals(
  normals: Float64Array,
  others: Float64Array,
  at: number,
): void {
  const share: number = unitOf(normals, at);
  const other: number = unitOf(others, at);
  for (let k: number = at; k < at + 3; ++k)
    normals[k] = normals[k]! * share - others[k]! * other;
}

/** What brings a vector to unit length, or 0 for one of no length. */
function unitOf(vectors: Float64Array, at: number): number {
  const length: number = hypotBinary64(
    vectors[at]!,
    vectors[at + 1]!,
    vectors[at + 2]!,
  );
  return length === 0 ? 0 : 1 / length;
}
