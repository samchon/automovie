import {
  AutoMovieEngineQuaternion,
  AutoMovieEngineSpace,
} from "@automovie/engine";
import type {
  IAutoMovieHeightRule,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITerrainGradePath } from "./ITerrainGradePath";

/**
 * A terminal frame's forward axis follows the direction of travel.
 *
 * @param path The resolved path.
 * @param rule The terrain's height rule.
 * @param index The terminal waypoint's index.
 * @param direction +1 from the first waypoint, -1 from the last.
 * @returns An upright frame on the ground at the waypoint, its +Z along the
 *   route away from the neighbouring waypoint's side.
 */
export function frameTerrainRouteEnd(
  path: ITerrainGradePath,
  rule: IAutoMovieHeightRule,
  index: number,
  direction: number,
): IAutoMovieTransform {
  const point: IAutoMovieVector3 = path.points[index]!;
  const other: IAutoMovieVector3 = path.points[index + direction]!;
  const yaw: number =
    (Math.atan2(
      (other.x - point.x) * direction,
      (other.z - point.z) * direction,
    ) *
      180) /
    Math.PI;
  return {
    translation: {
      ...point,
      y: AutoMovieEngineSpace.prepareSurfaceHeightAt({ height: rule })(
        point.x,
        point.z,
      ),
    },
    rotation: AutoMovieEngineQuaternion.prepareAxisAngle({ x: 0, y: 1, z: 0 })(
      yaw,
    ),
    scale: { x: 1, y: 1, z: 1 },
  };
}
