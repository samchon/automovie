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
    leave: (vector: IAutoMovieVector3): IAutoMovieVector3 => {
      const vx: number = vector.x;
      const xx: number = x.x * vx;
      const xy: number = x.y * vx;
      const xz: number = x.z * vx;
      const vy: number = vector.y;
      const yx: number = up.x * vy;
      const yy: number = up.y * vy;
      const yz: number = up.z * vy;
      const sumX: number = xx + yx;
      const sumY: number = xy + yy;
      const sumZ: number = xz + yz;
      const vz: number = vector.z;
      const zx: number = z.x * vz;
      const zy: number = z.y * vz;
      const zz: number = z.z * vz;
      return { x: sumX + zx, y: sumY + zy, z: sumZ + zz };
    },
  };
}
