import { AutoMovieGeometryMath } from "@automovie/geometry";
import type {
  IAutoMovieRigidTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { ITrackEnd } from "./ITrackEnd";

/** The place and the attitude that a frame has at one end of a track. */
export function placeOfEnd(
  { place, axes }: Pick<ITrackEnd, "place" | "axes">,
): IAutoMovieRigidTransform {
  const read = (values: Float64Array, first: number): IAutoMovieVector3 => ({
    x: values[first]!,
    y: values[first + 1]!,
    z: values[first + 2]!,
  });
  return {
    position: read(place, 0),
    rotation: AutoMovieGeometryMath.quaternionFromBasis(
      read(axes, 0),
      read(axes, 3),
      read(axes, 6),
    ),
  };
}
