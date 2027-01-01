import { AutoMovieGeometryVector3 } from "@automovie/geometry";
import type { IAutoMovieVector3 } from "@automovie/interface";

import type { ILevelFrame } from "./ILevelFrame";

/**
 * Turn the world so that a unit direction is y.
 *
 * The world axis farthest from it gives the best conditioned level axis. A direction
 * that is y leaves the world as it is, to the last bit.
 */
export function prepareLevelFrame(up: IAutoMovieVector3): ILevelFrame {
  const least: number = Math.min(
    Math.abs(up.x),
    Math.abs(up.y),
    Math.abs(up.z),
  );
  const axis: IAutoMovieVector3 =
    Math.abs(up.x) === least
      ? { x: 1, y: 0, z: 0 }
      : Math.abs(up.z) === least
        ? { x: 0, y: 0, z: 1 }
        : { x: 0, y: 1, z: 0 };
  const x: IAutoMovieVector3 = AutoMovieGeometryVector3.normalize(AutoMovieGeometryVector3.addScaled(axis, up, -AutoMovieGeometryVector3.dot(axis, up)));
  const z: IAutoMovieVector3 = AutoMovieGeometryVector3.cross(x, up);
  return {
    enter: (vector) => ({
      x: AutoMovieGeometryVector3.dot(x, vector),
      y: AutoMovieGeometryVector3.dot(up, vector),
      z: AutoMovieGeometryVector3.dot(z, vector),
    }),
    leave: (vector) => {
      const vx = vector.x;
      const xx = x.x * vx;
      const xy = x.y * vx;
      const xz = x.z * vx;
      const vy = vector.y;
      const yx = up.x * vy;
      const yy = up.y * vy;
      const yz = up.z * vy;
      const sumX = xx + yx;
      const sumY = xy + yy;
      const sumZ = xz + yz;
      const vz = vector.z;
      const zx = z.x * vz;
      const zy = z.y * vz;
      const zz = z.z * vz;
      return { x: sumX + zx, y: sumY + zy, z: sumZ + zz };
    },
  };
}
