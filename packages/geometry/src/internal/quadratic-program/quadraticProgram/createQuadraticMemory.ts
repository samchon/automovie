import type { IAutoMovieCreateQuadraticMemory } from "../../../math/algebra/IAutoMovieCreateQuadraticMemory";


/**
 * Create the zeroed workspace of one solve.
 *
 * Byte requests are positive integers up to 2^32-1, rounded up for float64
 * alignment. Nothing survives between solves.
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
