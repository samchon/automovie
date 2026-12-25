import {
  AutoMovieGeometryMath,
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
  IAutoMovieVector3,
} from "@automovie/interface";

import type { IPasses } from "../leg-solving/IPasses";
import type { IMassState } from "./IMassState";
import { massAt } from "./massAt";

/**
 * Tell the inertia of all bodies of a pose, taken as one stiff thing, about their common centre of
 * mass.
 *
 * It is asked only where something beside weight turns them, because a flight under weight alone turns
 * evenly.
 *
 * @param body Number of the body whose root gives the axes.
 * @returns xx, yy, zz, yz, zx, xy, kg m squared.
 */
export function inertiaOf(
  passes: Pick<IPasses, "sweepTree">,
  staging: IAutoMovieResolvedStaging,
  { bodies }: IAutoMovieResolvedPose,
  body: number,
): IAutoMovieStagingResult<Float64Array> {
  const { root } = bodies.find((one) => one.body === body)!;
  const columns: IAutoMovieVector3[] = [];
  for (
    const axis of
    [
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
    ]
  ) {
    // The momentum of one radian per second about an axis is a column of it.
    const turning: IAutoMovieVector3 = AutoMovieGeometryQuaternion.rotateVector(
      root.rotation,
      axis,
    );
    const turned: IAutoMovieStagingResult<IMassState> = massAt(
      passes,
      staging,
      {
        bodies: bodies.map((one) => ({
          ...one,
          velocity: {
            linear: AutoMovieGeometryVector3.cross(
              turning,
              AutoMovieGeometryVector3.subtract(
                one.root.position,
                root.position,
              ),
            ),
            angular: AutoMovieGeometryVector3.scale(
              turning,
              AutoMovieGeometryMath.degrees(1),
            ),
          },
          rates: new Float64Array(one.values.length),
        })),
      },
      bodies.map((one) => one.body),
    );
    if (!turned.success) return turned;
    columns.push(
      AutoMovieGeometryQuaternion.rotateVector(
        AutoMovieGeometryQuaternion.inverse(root.rotation),
        turned.value.turning,
      ),
    );
  }
  const [x, y, z] = columns as [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3];
  return {
    success: true,
    value: Float64Array.of(x.x, y.y, z.z, y.z, z.x, x.y),
  };
}
