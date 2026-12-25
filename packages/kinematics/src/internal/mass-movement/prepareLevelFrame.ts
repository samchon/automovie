import { AutoMovieGeometryVector3 as V } from "@automovie/geometry";
import type { IAutoMovieVector3 as Vector } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";

/**
 * Turn the world so that a unit direction is y.
 *
 * The world axis farthest from it gives the best conditioned level axis. A direction
 * that is y leaves the world as it is, to the last bit.
 */
export function prepareLevelFrame(up: Vector): ILevelFrame {
  const least: number = Math.min(
    Math.abs(up.x),
    Math.abs(up.y),
    Math.abs(up.z),
  );
  const axis: Vector =
    Math.abs(up.x) === least
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(up.z) === least
        ? { x: 0, y: 0, z: 1 }
        : { x: 0, y: 1, z: 0 };
  const x: Vector = V.normalize(V.addScaled(axis, up, -V.dot(axis, up)));
  const z: Vector = V.cross(x, up);
  return {
    enter: (vector) => ({
      x: V.dot(x, vector),
      y: V.dot(up, vector),
      z: V.dot(z, vector),
    }),
    leave: (vector) =>
      V.addScaled(V.addScaled(V.scale(x, vector.x), up, vector.y), z, vector.z),
  };
}
