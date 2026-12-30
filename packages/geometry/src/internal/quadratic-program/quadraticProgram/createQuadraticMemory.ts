import type { IAutoMovieCreateQuadraticMemory } from "../../../math/algebra/IAutoMovieCreateQuadraticMemory";
import { createQuadraticFloats } from "./createQuadraticFloats";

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
  const floats: Float64Array = createQuadraticFloats(bytes);
  return {
    heap: {
      floats,
      integers: new Int32Array(floats.buffer),
    },
    address: 0,
  };
}
