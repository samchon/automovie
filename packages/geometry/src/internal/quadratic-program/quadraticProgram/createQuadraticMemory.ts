import type { IAutoMovieCreateQuadraticMemory } from "../../../math/algebra/IAutoMovieCreateQuadraticMemory";

/**
 * Create the zeroed workspace of one solve.
 *
 * Byte requests are positive integers up to `0xffffffff` (`2^32 - 1` bytes, the
 * maximum unsigned 32-bit byte offset representable by the solver's 32-bit
 * workspace addressing), rounded up to 8-byte alignment for `Float64Array`
 * views. Nothing survives between solves.
 */
export function createQuadraticMemory(
  bytes: number,
): IAutoMovieCreateQuadraticMemory.IResult {
  if (bytes <= 0 || bytes > 0xffffffff)
    throw new Error(
      "Quadratic workspace needs a positive bounded integer byte count.",
    );
  const buffer: ArrayBuffer = new ArrayBuffer(8 * Math.ceil(bytes / 8));
  return {
    heap: {
      floats: new Float64Array(buffer),
      integers: new Int32Array(buffer),
    },
    address: 0,
  };
}
