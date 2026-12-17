import type { IAutoMoviePlanarPoint } from "@automovie/interface";

import { ENVIRONMENT_TOUCH } from "../ENVIRONMENT_TOUCH";

/**
 * A ring without points that lie on their neighbours or on the straight line
 * between them, to the touch distance. A ring without area has none left.
 */
export function cleanBuildingRing(
  ring: readonly IAutoMoviePlanarPoint[],
): IAutoMoviePlanarPoint[] {
  const kept: IAutoMoviePlanarPoint[] = [...ring];
  for (let at: number = 0; at < kept.length; ) {
    const point: IAutoMoviePlanarPoint = kept[at]!;
    const before: IAutoMoviePlanarPoint =
      kept[(at + kept.length - 1) % kept.length]!;
    const after: IAutoMoviePlanarPoint = kept[(at + 1) % kept.length]!;
    const x: number = after.x - before.x;
    const y: number = after.y - before.y;
    const length: number = Math.hypot(x, y);
    const off: number =
      length <= ENVIRONMENT_TOUCH
        ? 0
        : Math.abs(x * (point.y - before.y) - y * (point.x - before.x)) /
          length;
    if (off > ENVIRONMENT_TOUCH && !meets(point, before)) {
      ++at;
      continue;
    }
    kept.splice(at, 1);
    // The neighbours now meet each other, so the earlier one is read again.
    at = Math.max(0, at - 1);
  }
  return kept;
}

function meets(left: IAutoMoviePlanarPoint, right: IAutoMoviePlanarPoint): boolean {
  return (
    Math.hypot(left.x - right.x, left.y - right.y) <= ENVIRONMENT_TOUCH
  );
}
