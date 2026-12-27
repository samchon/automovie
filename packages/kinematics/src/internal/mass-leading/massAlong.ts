import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsMassMovement } from "../../services/AutoMovieKinematicsMassMovement";

const AXES: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Tell a wanted place of a mass by directions.
 *
 * @param within Attitude in the world of the frame that the wish is stated in, and which of its
 *   own axes are free. Absent, the whole place is wanted.
 * @param velocity Terminal velocity in world axes, where one is wanted.
 */
export function massAlong(
  centre: IAutoMovieVector3,
  within?: { readonly rotation: IAutoMovieQuaternion; readonly isOpen: readonly boolean[] },
  velocity?: IAutoMovieVector3,
): readonly AutoMovieKinematicsMassMovement.IAlong[] {
  const directions: readonly IAutoMovieVector3[] = within?.isOpen.includes(true)
    ? AXES.filter((_, axis) => !within.isOpen[axis]).map((axis) =>
        AutoMovieGeometryQuaternion.rotateVector(within.rotation, axis),
      )
    : AXES;
  return directions.map((direction) => ({
    direction,
    place: AutoMovieGeometryVector3.dot(direction, centre),
    ...(velocity ? { rate: AutoMovieGeometryVector3.dot(direction, velocity) } : {}),
  }));
}
