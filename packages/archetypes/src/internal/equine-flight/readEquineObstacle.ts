import { AutoMovieEngineQuaternion, AutoMovieEngineVector3 } from "@automovie/engine";
import type { IAutoMovieVector3 } from "@automovie/interface";
import type { AutoMovieArchetypeTrajectory } from "../../core/AutoMovieArchetypeTrajectory";
import type { AutoMovieArchetypeQuadrupedFooting } from "../../animals/AutoMovieArchetypeQuadrupedFooting";

import type { IEquineObstacleObstacle } from "./IEquineObstacleObstacle";

/**
 * Read the obstacles across a straight leg.
 * Parameter plan: The admitted trajectory plan.
 * Parameter span: The leg's span.
 * Parameter footing: The authored footing, if any.
 * Returns: The obstacles in trajectory order.
 */
export function readEquineObstacle(
  plan: AutoMovieArchetypeTrajectory.IPlan,
  span: AutoMovieArchetypeTrajectory.ILegSpan,
  footing: AutoMovieArchetypeQuadrupedFooting.IScene | undefined,
): IEquineObstacleObstacle[] {
  const origin: AutoMovieArchetypeTrajectory.IState = plan.at(
    plan.when(span.from),
  );
  const start: IAutoMovieVector3 = origin.placement.translation;
  const ahead: IAutoMovieVector3 = AutoMovieEngineQuaternion.rotateVector(
    origin.placement.rotation,
    { x: 0, y: 0, z: 1 },
  );
  const obstacles: IEquineObstacleObstacle[] = [];
  for (const pole of footing?.poles ?? []) {
    const along: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pole.to,
      pole.from,
    );
    const cross: number = ahead.x * along.z - ahead.z * along.x;
    if (cross === 0) continue;
    const offset: IAutoMovieVector3 = AutoMovieEngineVector3.subtract(
      pole.from,
      start,
    );
    const distance: number =
      (offset.x * along.z - offset.z * along.x) / cross;
    const share: number = (offset.x * ahead.z - offset.z * ahead.x) / cross;
    if (share < 0 || share > 1 || distance <= 0 || distance >= span.span)
      continue;
    const half: number =
      (pole.radius * Math.hypot(along.x, along.z)) / Math.abs(cross);
    obstacles.push({
      from: span.from + distance - half,
      to: span.from + distance + half,
      top: Math.max(pole.from.y, pole.to.y) + pole.radius - start.y,
    });
  }

  // The leg's cover by each plane, by the slab method on X and Z.
  const covered: ICover[] = [];
  for (const plane of footing?.planes ?? []) {
    let low: number = 0;
    let high: number = span.span;
    for (const [origin0, direction, bounds] of [
      [start.x, ahead.x, plane.x],
      [start.z, ahead.z, plane.z],
    ] as const) {
      if (direction === 0) {
        if (origin0 < bounds[0] || origin0 >= bounds[1]) high = -1;
        continue;
      }
      const a: number = (bounds[0] - origin0) / direction;
      const b: number = (bounds[1] - origin0) / direction;
      low = Math.max(low, Math.min(a, b));
      high = Math.min(high, Math.max(a, b));
    }
    if (high > low) covered.push({ low, high });
  }
  covered.sort((a: ICover, b: ICover): number => a.low - b.low);
  let reach: number | undefined;
  for (const { low, high } of covered) {
    if (reach !== undefined && low > reach)
      obstacles.push({
        from: span.from + reach,
        to: span.from + low,
        top: 0,
      });
    reach = reach === undefined ? high : Math.max(reach, high);
  }
  return obstacles.sort(
    (a: IEquineObstacleObstacle, b: IEquineObstacleObstacle): number => a.from - b.from,
  );
}

/**
 * One plane's cover of the leg, metres from the leg's start.
 */
interface ICover {
  /**
   * Where the cover begins.
   */
  low: number;
  /**
   * Where it ends.
   */
  high: number;
}
