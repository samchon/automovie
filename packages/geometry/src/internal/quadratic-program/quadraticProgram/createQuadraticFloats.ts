/** Allocate whole binary64 slots under the workspace's unsigned byte limit. */
export function createQuadraticFloats(bytes: number): Float64Array {
  if (bytes <= 0 || bytes > 0xffffffff)
    throw new Error(
      "Quadratic workspace needs a positive bounded integer byte count.",
    );
  return new Float64Array(Math.ceil(bytes / Float64Array.BYTES_PER_ELEMENT));
}
