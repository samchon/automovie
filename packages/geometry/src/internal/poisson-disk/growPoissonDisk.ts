import type { IAutoMovieVector2 } from "@automovie/interface";

import { cosBinary64 } from "../binary64/binary64Operations/cosBinary64";
import { sinBinary64 } from "../binary64/binary64Operations/sinBinary64";
import type { IGrowPoissonDiskProps } from "./IGrowPoissonDiskProps";
import { POISSON_CANDIDATES } from "./POISSON_CANDIDATES";
import { fillPoissonDisk } from "./fillPoissonDisk";
import { preparePoissonGrid } from "./preparePoissonGrid";

/**
 * Add random points to a rectangle, each a least distance from every other,
 * until it holds the count or has no room for another.
 *
 * Bridson 2007, "Fast Poisson Disk Sampling in Arbitrary Dimensions", as
 * `PoissonDisk` of SciPy `e29dcb65a2` (`scipy/stats/_qmc.py`, BSD-3) runs it:
 * each point of the pool in turn throws its candidates into the disk of twice the
 * distance about it, and those that keep the distance join the pool. What room
 * that leaves is then filled (`fillPoissonDisk`).
 *
 * @reference [SciPy](https://github.com/scipy/scipy): the pool of the disk sampling
 */
export function growPoissonDisk(props: IGrowPoissonDiskProps): void {
  const { min, max, distance, points, draw, count = Infinity } = props;
  const grid = preparePoissonGrid({
    min,
    max,
    distance,
    dense: props.count === undefined,
  });
  for (const [i, point] of points.entries()) grid.add(point, i);
  const pool: number[] = points.map((_, i) => i);
  while (pool.length !== 0 && points.length < count) {
    const at: number = Math.floor(draw() * pool.length);
    const center: IAutoMovieVector2 = points[pool[at]!]!;
    pool[at] = pool[pool.length - 1]!;
    pool.pop();
    for (
      let k: number = 0;
      k < POISSON_CANDIDATES && points.length < count;
      ++k
    ) {
      // The square root spreads the candidates evenly over the disk's area.
      const radius: number = 2 * distance * Math.sqrt(draw());
      const angle: number = 2 * Math.PI * draw();
      // Too near its own center, wherever it lies.
      if (radius < distance) continue;
      const candidate: IAutoMovieVector2 = {
        x: max.x > min.x ? center.x + radius * cosBinary64(angle) : min.x,
        y: max.y > min.y ? center.y + radius * sinBinary64(angle) : min.y,
      };
      if (
        candidate.x < min.x || candidate.y < min.y || candidate.x > max.x || candidate.y > max.y ||
        !grid.free(candidate, points)
      )
        continue;
      grid.add(candidate, points.length);
      pool.push(points.length);
      points.push(candidate);
    }
  }
  // Thirty candidates that miss leave room here and there.
  if (points.length < count) fillPoissonDisk(props, grid);
}
