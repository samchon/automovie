import { AutoMovieEnginePhysics } from "@automovie/engine";
import type {
  IAutoMoviePhysicalShape,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import { BOUND_ROUNDING } from "./BOUND_ROUNDING";
import type { IShapeReading } from "./IShapeReading";

/** Prepare the enclosing world box and the exact reader for one fixed shape. */
export function prepareShape(
  pose: IAutoMovieRigidTransform,
  shape: IAutoMoviePhysicalShape,
): IShapeReading {
  const { min, max } = AutoMovieEnginePhysics.preparePhysicalShapeBounds(shape)(
    pose,
  );
  const padding: number =
    BOUND_ROUNDING *
    Math.max(
      1,
      Math.abs(min.x),
      Math.abs(min.y),
      Math.abs(min.z),
      Math.abs(max.x),
      Math.abs(max.y),
      Math.abs(max.z),
    );
  return {
    min: { x: min.x - padding, y: min.y - padding, z: min.z - padding },
    max: { x: max.x + padding, y: max.y + padding, z: max.z + padding },
    distance: AutoMovieEnginePhysics.preparePhysicalShapeSegmentDistance(shape)(
      pose,
    ),
  };
}
