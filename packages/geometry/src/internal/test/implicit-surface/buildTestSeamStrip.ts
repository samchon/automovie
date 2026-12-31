/**
 * Build a flat strip of ten points in two rows a metre apart, whose five columns two regions share.
 *
 * A vertex counts its column twice, and one for the upper row. The columns 0 to 2 belong to the
 * region 0 and the columns 3 and 4 to the region 1. The first cell has its own copies 10 and 11 of
 * the second column, so a way over the strip leads over them by their place alone.
 */
export function buildTestSeamStrip(): {
  readonly restPositions: number[];
  readonly restNormals: number[];
  readonly indices: number[];
  readonly vertexRegions: number[];
} {
  const cell = (a: number, b: number, c: number, d: number): number[] => [a, c, b, c, d, b];
  const restPositions: number[] = [0, 1, 2, 3, 4, 1].flatMap((x) => [x, 0, 0, x, 1, 0]);
  return {
    restPositions,
    restNormals: restPositions.map((_, at) => at % 3 === 2 ? 1 : 0),
    indices: [...cell(0, 1, 10, 11), ...cell(2, 3, 4, 5), ...cell(4, 5, 6, 7), ...cell(6, 7, 8, 9)],
    vertexRegions: [0, 0, 0, 0, 0, 0, 1, 1, 1, 1, 0, 0],
  };
}
