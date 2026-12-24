import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieVector3 } from "@automovie/interface";

/** Greatest square of the sine of an angle that comes from rounding alone. */
const ROUNDING: number = 1e-18;

const AXES: readonly IAutoMovieVector3[] = [{ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }, { x: 0, y: 0, z: 1 }];

/**
 * Tell which axes of the world are free when some axes of a frame are.
 *
 * What is free is a line, a plane or the space. It can be told by axes of the world only when
 * some of them span it: a level plane is free by two of them however the frame is turned
 * about the upright line, and a level line that runs aslant is not.
 *
 * @param rotation Attitude of the frame in the world.
 * @param isOpen Whether its own axes are free.
 * @returns Whether each axis of the world is free, or `null` when no axes of it tell that.
 */
export function openAxes(rotation: IAutoMovieQuaternion, isOpen: readonly boolean[]): readonly boolean[] | null {
  // How much of an axis of the world lies in what is free and in what is wanted.
  const parts: readonly (readonly [free: number, wanted: number])[] = (["x", "y", "z"] as const).map((name) => {
    const part: [number, number] = [0, 0];
    AXES.forEach((axis, index): void => {
      const along: number = AutoMovieGeometryQuaternion.rotateVector(rotation, axis)[name];
      part[isOpen[index] ? 0 : 1] += along * along;
    });
    return part;
  });
  return parts.every(([free, wanted]) => Math.min(free, wanted) <= ROUNDING) ? parts.map(([free, wanted]) => free > wanted) : null;
}
