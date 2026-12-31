import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

/** Give the shortest turn that brings `+Y` to a unit direction, and half a turn about X to `-Y`. */
export function turnUpTo({ x, y, z }: IAutoMovieVector3): IAutoMovieQuaternion {
  return y > -1 + Number.EPSILON
    ? AutoMovieGeometryQuaternion.normalize({ x: z, y: 0, z: -x, w: 1 + y })
    : { x: 1, y: 0, z: 0, w: 0 };
}
