import {
  AutoMovieGeometryGravity,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieFlameCue,
  IAutoMovieQuaternion,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IFlameAir } from "./IFlameAir";

/** Read the wind and gravity of a flame. Hot gas rises against gravity by the shortest turn from +Y. */
export function flameAir(
  { wind, gravity }: Pick<IAutoMovieFlameCue, "wind" | "gravity">,
): IFlameAir {
  const pull: number = gravity
    ? AutoMovieGeometryVector3.length(gravity)
    : AutoMovieGeometryGravity.STANDARD;
  const up: IAutoMovieVector3 = gravity
    ? AutoMovieGeometryVector3.scale(gravity, -1 / pull)
    : { x: 0, y: 1, z: 0 };
  const rotation: IAutoMovieQuaternion = up.y <= -1
    ? { x: 1, y: 0, z: 0, w: 0 }
    : AutoMovieGeometryQuaternion.normalize({
        x: up.z,
        y: 0,
        z: -up.x,
        w: 1 + up.y,
      });
  const { x: east, z: south }: IAutoMovieVector3 = wind
    ? AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(rotation),
        wind,
      )
    : { x: 0, y: 0, z: 0 };
  return {
    gravity: pull / AutoMovieGeometryGravity.STANDARD,
    rotation,
    east,
    south,
  };
}
