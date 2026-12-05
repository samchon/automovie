import {
  IAutoMovieQuaternion,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieEngineQuaternion } from "../../math/AutoMovieEngineQuaternion";
import { AutoMovieEngineVector3 } from "../../math/AutoMovieEngineVector3";

/**
 * Extra radius covering the arc a rotated local centre sweeps between two
 * camera states: the sagitta `r(1 - cos(θ/2))` of the shortest-path rotation
 * angle `θ`, which is the largest gap between a constant-speed arc point and
 * the chord point at the same interval fraction.
 */
export function rotationArcMargin(
  first: IAutoMovieTransform,
  second: IAutoMovieTransform,
  center: IAutoMovieVector3,
): number {
  const a: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    first.rotation,
  );
  const b: IAutoMovieQuaternion = AutoMovieEngineQuaternion.normalize(
    second.rotation,
  );
  const dot: number = Math.min(
    1,
    Math.abs(a.x * b.x + a.y * b.y + a.z * b.z + a.w * b.w),
  );
  const angle: number = 2 * Math.acos(dot);
  const maximumOffset: number = Math.max(
    AutoMovieEngineVector3.length({
      x: center.x * first.scale.x,
      y: center.y * first.scale.y,
      z: center.z * first.scale.z,
    }),
    AutoMovieEngineVector3.length({
      x: center.x * second.scale.x,
      y: center.y * second.scale.y,
      z: center.z * second.scale.z,
    }),
  );
  return maximumOffset * (1 - Math.cos(angle / 2));
}
