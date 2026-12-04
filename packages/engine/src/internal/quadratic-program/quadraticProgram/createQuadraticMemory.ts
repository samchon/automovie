import { type IAutoMovieCreateQuadraticMemory } from "@automovie/interface";

/**
 * Create the workspace of one quadratic solve. Byte requests are positive
 * integers at most 2^32-1, rounded up for aligned float64 storage. Each call
 * gives fresh zero-initialized storage at byte address zero, so no factor,
 * iterate or previous value survives into the next solve.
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
