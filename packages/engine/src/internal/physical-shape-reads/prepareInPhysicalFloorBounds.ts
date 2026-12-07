import type {
  IAutoMoviePhysicalShape,
  IAutoMoviePhysicalShapeBounds,
  IAutoMoviePhysicalSimulationInput,
  IAutoMovieRigidTransform,
} from "@automovie/interface";

import {
  preparePhysicalShapeBounds,
} from "../physical-bounds/preparePhysicalShapeBounds";

export function prepareInPhysicalFloorBounds(
  shape: IAutoMoviePhysicalShape,
  floor: IAutoMoviePhysicalSimulationInput.IInput["floorBounds"],
): (pose: IAutoMovieRigidTransform) => boolean {
  const boundsOf: ReturnType<typeof preparePhysicalShapeBounds> =
    preparePhysicalShapeBounds(shape);
  return (pose: IAutoMovieRigidTransform): boolean => {
  /*
   * Whether a placed shape's horizontal bounds stay inside the declared floor.
   */
    const bounds: IAutoMoviePhysicalShapeBounds.IResult = boundsOf(pose);
    return (
    bounds.min.x >= floor.min.x &&
    bounds.max.x <= floor.max.x &&
    bounds.min.z >= floor.min.z &&
    bounds.max.z <= floor.max.z
  );
  };
}
