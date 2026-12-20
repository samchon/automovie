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
  const corners: IAutoMovieVector3[] = [bounds.min.x, bounds.max.x].flatMap(
    (x) =>
      [bounds.min.y, bounds.max.y].flatMap((y) =>
        [bounds.min.z, bounds.max.z].map((z) => place.local({ x, y, z })),
      ),
  );
  return (motion): IAutoMovieFormationBounds => {
    const moved = corners.map(place.at(motion).point);
    return {
      min: {
        x: Math.min(...moved.map((point) => point.x)),
        y: Math.min(...moved.map((point) => point.y)),
        z: Math.min(...moved.map((point) => point.z)),
      },
      max: {
        x: Math.max(...moved.map((point) => point.x)),
        y: Math.max(...moved.map((point) => point.y)),
        z: Math.max(...moved.map((point) => point.z)),
      },
    };
  };
}
