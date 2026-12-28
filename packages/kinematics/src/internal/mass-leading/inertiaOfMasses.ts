import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { AutoMovieKinematicsTreeSweep } from "../../services/AutoMovieKinematicsTreeSweep";
import { joinMasses } from "./joinMasses";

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
  masses: readonly AutoMovieKinematicsTreeSweep.IMass[],
  bodies: readonly IAutoMovieResolvedPose.IBody[],
  body: number,
): Float64Array {
  const { root } = bodies.find((one) => one.body === body)!;
  // The momentum of one radian per second about an axis is a column of it.
  const columnOf = (axis: IAutoMovieVector3): IAutoMovieVector3 => {
    const turning: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      root.rotation,
      axis,
    );
    const angular: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(
      turning,
      AutoMovieGeometryMath.degrees(1),
    );
    const turned: IAutoMovieVector3 = joinMasses(
      masses,
      bodies.map((one) => ({
        velocity: {
          linear: AutoMovieGeometryVector3.cross(
            turning,
            AutoMovieGeometryVector3.subtract(one.root.position, root.position),
          ),
          angular,
        },
        rates: null,
      })),
    ).turning;
    return AutoMovieGeometryQuaternion.rotateVector(
      AutoMovieGeometryQuaternion.inverse(root.rotation),
      turned,
    );
  };
  const x: IAutoMovieVector3 = columnOf({ x: 1, y: 0, z: 0 });
  const y: IAutoMovieVector3 = columnOf({ x: 0, y: 1, z: 0 });
  const z: IAutoMovieVector3 = columnOf({ x: 0, y: 0, z: 1 });
  return Float64Array.of(x.x, y.y, z.z, y.z, z.x, x.y);
}
