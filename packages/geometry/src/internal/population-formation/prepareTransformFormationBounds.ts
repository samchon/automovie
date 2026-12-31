import type {
  IAutoMovieFormationBounds,
  IAutoMovieFormationMotionState,
  IAutoMovieVector3,
} from "@automovie/interface";

import { prepareFormationFrame } from "./prepareFormationFrame";

export function prepareTransformFormationBounds(
  bounds: IAutoMovieFormationBounds,
  anchor: IAutoMovieVector3,
  baseFacingDeg: number = 0,
): (motion: IAutoMovieFormationMotionState) => IAutoMovieFormationBounds {
  const place = prepareFormationFrame(anchor, baseFacingDeg);
  const { min, max } = bounds;
  const corners: IAutoMovieVector3[] = [];
  for (const x of Object.is(min.x, max.x) ? [min.x] : [min.x, max.x])
    for (const z of Object.is(min.z, max.z) ? [min.z] : [min.z, max.z])
      corners.push(place.local({ x, y: min.y, z }));
  const top: number = max.y;
  const bottom: number = min.y;
  return (motion): IAutoMovieFormationBounds => {
    const { point } = place.at(motion);
    const low: IAutoMovieVector3 = point(corners[0]!);
    const high: IAutoMovieVector3 = { ...low };
    function include(at: IAutoMovieVector3): void {
      low.x = Math.min(low.x, at.x);
      low.y = Math.min(low.y, at.y);
      low.z = Math.min(low.z, at.z);
      high.x = Math.max(high.x, at.x);
      high.y = Math.max(high.y, at.y);
      high.z = Math.max(high.z, at.z);
    }
    for (let i: number = 1; i < corners.length; ++i) include(point(corners[i]!));
    // Only tilt mixes the two heights into the horizontal coordinates.
    if (motion.tilt === undefined) high.y = top + motion.translation.y;
    else if (!Object.is(bottom, top))
      for (const corner of corners) include(point({ ...corner, y: top }));
    return { min: low, max: high };
  };
}
