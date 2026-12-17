import type { IAutoMovieVector3 } from "@automovie/interface";

/**
 * The end of the next group proven outside a link's reach, or the
 * starting index when it still needs individual sphere checks.
 * Only full groups need a table. Use the nearest centre on each axis
 * and the largest radius and travel independently, in the scalar
 * screen's subtraction order. The nearest axis gap is a lower bound on
 * every member's distance. Keep extreme inputs on the scalar hypot path.
 */
export function prepareHumanArmShapeSkip(
  obstacles: readonly IObstacle[],
  travel?: Float64Array,
): (
  first: number,
  centre: IAutoMovieVector3,
  radius: number,
  reach: number,
) => number {
  const end: number = obstacles.length - obstacles.length % GROUP;
  const bounds: Float64Array = new Float64Array(end);
  for (let first: number = 0; first < end; first += GROUP) {
    let minX: number = Infinity;
    let minY: number = Infinity;
    let minZ: number = Infinity;
    let maxX: number = -Infinity;
    let maxY: number = -Infinity;
    let maxZ: number = -Infinity;
    let radius: number = 0;
    let moved: number = 0;
    for (let i: number = first; i < first + GROUP; ++i) {
      const item: IObstacle = obstacles[i]!;
      const centre: IAutoMovieVector3 = item.shape.centre;
      minX = Math.min(minX, centre.x);
      minY = Math.min(minY, centre.y);
      minZ = Math.min(minZ, centre.z);
      maxX = Math.max(maxX, centre.x);
      maxY = Math.max(maxY, centre.y);
      maxZ = Math.max(maxZ, centre.z);
      radius = Math.max(radius, item.shape.radius);
      if (travel !== undefined) moved = Math.max(moved, travel[item.index]!);
    }
    bounds[first] = minX;
    bounds[first + 1] = minY;
    bounds[first + 2] = minZ;
    bounds[first + 3] = maxX;
    bounds[first + 4] = maxY;
    bounds[first + 5] = maxZ;
    bounds[first + 6] = radius;
    bounds[first + 7] = Math.max(-minX, -minY, -minZ, maxX, maxY, maxZ) < 1e150
      ? moved : Infinity;
  }
  return (
    first: number,
    centre: IAutoMovieVector3,
    radius: number,
    reach: number,
  ): number => {
    if (first >= end || first % GROUP !== 0) return first;
    const { x, y, z }: IAutoMovieVector3 = centre;
    if (!(Math.max(Math.abs(x), Math.abs(y), Math.abs(z)) <
      1e150))
      return first;
    while (first < end) {
      const gap: number = Math.max(
        0,
        bounds[first]! - x,
        bounds[first + 1]! - y,
        bounds[first + 2]! - z,
        x - bounds[first + 3]!,
        y - bounds[first + 4]!,
        z - bounds[first + 5]!,
      );
      if (
        !(Math.sqrt(gap * gap) - radius - bounds[first +
        6]! >=
        reach + bounds[first +
        7]!)
      )
        break;
      first += GROUP;
    }
    return first;
  };
}

/** Adjacent collider shapes stay in their original witness order. */
const GROUP: number = 8;

interface IObstacle {
  readonly index: number;
  readonly shape: { readonly centre: IAutoMovieVector3; readonly radius: number };
}
