import type { IAutoMoviePlanarPoint, IAutoMovieRandom } from "@automovie/interface";

const POISSON_CANDIDATES = 30;

/**
 * Fill a rectangle with random points that keep a least distance.
 *
 * Bridson 2007, "Fast Poisson Disk Sampling in Arbitrary Dimensions", as
 * `PoissonDisk` of SciPy `e29dcb65a2` (`scipy/stats/_qmc.py`, BSD-3) runs it:
 * each point of the pool in turn throws thirty candidates into the disk of twice
 * the distance about it, and those that keep the distance join the pool. A
 * candidate is compared with the cells up to two away, since a cell's diagonal is
 * the distance and so no cell holds two points.
 *
 * @param width Size along `x`, above zero.
 * @param depth Size along `y`, above zero.
 * @param distance Least distance between two points, above zero.
 * @param random The stream, read from its start.
 * @returns The points from the rectangle's least corner, in the order found.
 */
export function samplePoissonDisk(
  width: number,
  depth: number,
  distance: number,
  random: IAutoMovieRandom,
): IAutoMoviePlanarPoint[] {
  const cell: number = distance / Math.SQRT2;
  const columns: number = Math.floor(width / cell) + 1;
  const rows: number = Math.floor(depth / cell) + 1;
  // Bound the actual allocation, including the border cells of thin strips.
  if (!(columns * rows <= 1_000_000)) throw new RangeError("The planting exceeds one million cells");
  const grid: Int32Array = new Int32Array(columns * rows).fill(-1);
  const points: IAutoMoviePlanarPoint[] = [];
  const pool: number[] = [];
  let drawn: number = 0;
  const draw = (): number => random.float(drawn++);

  add({ x: draw() * width, y: draw() * depth });
  while (pool.length !== 0) {
    const at: number = Math.floor(draw() * pool.length);
    const center: IAutoMoviePlanarPoint = points[pool[at]!]!;
    pool[at] = pool[pool.length - 1]!;
    pool.pop();
    for (let k: number = 0; k < POISSON_CANDIDATES; ++k) {
      // The square root spreads the candidates evenly over the disk's area.
      const radius: number = 2 * distance * Math.sqrt(draw());
      const angle: number = 2 * Math.PI * draw();
      const candidate: IAutoMoviePlanarPoint = {
        x: center.x + radius * Math.cos(angle),
        y: center.y + radius * Math.sin(angle),
      };
      if (free(candidate)) add(candidate);
    }
  }
  return points;

  function add(point: IAutoMoviePlanarPoint): void {
    grid[
      Math.floor(point.y / cell) * columns + Math.floor(point.x / cell)
    ] = points.length;
    pool.push(points.length);
    points.push(point);
  }

  function free(point: IAutoMoviePlanarPoint): boolean {
    const { x, y } = point;
    if (!(x >= 0 && y >= 0 && x <= width && y <= depth)) return false;
    const column: number = Math.floor(x / cell);
    const row: number = Math.floor(y / cell);
    if (grid[row * columns + column] !== -1) return false;
    for (let j: number = Math.max(0, row - 2); j <= Math.min(rows - 1, row + 2); ++j)
      for (
        let i: number = Math.max(0, column - 2);
        i <= Math.min(columns - 1, column + 2);
        ++i
      ) {
        const other: number = grid[j * columns + i]!;
        if (
          other !== -1 &&
          Math.hypot(points[other]!.x - x, points[other]!.y - y) < distance
        )
          return false;
      }
    return true;
  }
}
