import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
} from "@automovie/interface";

/**
 * Lay the difference between two poses of one second on the pose of another second.
 *
 * Only the given unknowns take it, each coordinate as a number within its range and each root by the
 * way in the world and the turn about its own origin. Everything else stays as in `there`.
 *
 * @param below The pose of the movement at the second that was solved.
 * @param solved The pose that was solved there.
 * @param there The pose of the same movement at the other second.
 */
export function carryDifference(
  { bodies }: Pick<IAutoMovieResolvedStaging, "bodies">,
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  below: IAutoMovieResolvedPose,
  solved: IAutoMovieResolvedPose,
  there: IAutoMovieResolvedPose,
): IAutoMovieResolvedPose {
  return {
    bodies: there.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own: readonly IAutoMovieResolvedPart.IUnknown[] = unknowns.filter(
        ({ body }) => body === one.body,
      );
      const from: IAutoMovieResolvedPose.IBody | undefined = below.bodies.find(
        ({ body }) => body === one.body,
      );
      const to: IAutoMovieResolvedPose.IBody | undefined = solved.bodies.find(
        ({ body }) => body === one.body,
      );
      if (own.length === 0 || from === undefined || to === undefined)
        return one;
      const values: Float64Array = one.values.slice();
      for (
        const coordinate of
        new Set(own.flatMap(({ coordinates }) => [...coordinates]))
      ) {
        const { least, most } = bodies[one.body]!.rig.coordinates[coordinate]!;
        const value: number = one.values[coordinate]! + (to.values[coordinate]! - from.values[coordinate]!);
        values[coordinate] = Math.min(most, Math.max(least, value));
      }
      if (!own.some(({ root }) => root)) return { ...one, values };
      return {
        ...one,
        values,
        root: {
          position: V.add(
            one.root.position,
            V.subtract(to.root.position, from.root.position),
          ),
          rotation: Q.normalize(
            Q.multiply(
              Q.multiply(to.root.rotation, Q.inverse(from.root.rotation)),
              one.root.rotation,
            ),
          ),
        },
      };
    }),
  };
}
