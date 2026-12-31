import { AutoMovieGeometryQuaternion } from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { joinInertias } from "./joinInertias";

/**
 * Tell the inertia of bodies that are already swept, taken as one stiff thing, about their common
 * centre of mass.
 *
 * @param masses What the sweep of each body gave.
 * @param bodies The poses of these bodies, in the same order.
 * @param body Number of the body whose root gives the axes.
 * @returns xx, yy, zz, yz, zx, xy, kg m squared.
 */
export function inertiaOfMasses(
  masses: readonly AutoMovieKinematicsTreeSweep.IInertia[],
  bodies: readonly IAutoMovieResolvedPose.IBody[],
  body: number,
): Float64Array {
  const { rotation } = bodies.find((one) => one.body === body)!.root;
  const [xx, yy, zz, yz, zx, xy]: Float64Array = joinInertias(masses).inertia;
  // The momentum of one radian per second about an axis is a column of it.
  const columnOf = (axis: IAutoMovieVector3): IAutoMovieVector3 => {
    const { x, y, z }: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(rotation, axis);
    return AutoMovieGeometryQuaternion.rotateVector(AutoMovieGeometryQuaternion.inverse(rotation), {
      x: xx! * x + xy! * y + zx! * z,
      y: xy! * x + yy! * y + yz! * z,
      z: zx! * x + yz! * y + zz! * z,
    });
  };
  const x: IAutoMovieVector3 = columnOf({ x: 1, y: 0, z: 0 });
  const y: IAutoMovieVector3 = columnOf({ x: 0, y: 1, z: 0 });
  const z: IAutoMovieVector3 = columnOf({ x: 0, y: 0, z: 1 });
  return Float64Array.of(x.x, y.y, z.z, y.z, z.x, x.y);
}
