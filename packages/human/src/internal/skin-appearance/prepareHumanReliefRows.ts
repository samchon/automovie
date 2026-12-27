/** Three consecutive rows of heights and projected gradients for the skin normal map. */
export function prepareHumanReliefRows(width: number): {
  readonly heights: Float32Array;
  readonly gradients: Float32Array;
} {
  const rows: Float32Array = new Float32Array(6 * width);
  return {
    heights: rows.subarray(0, 3 * width),
    gradients: rows.subarray(3 * width),
  };
}
