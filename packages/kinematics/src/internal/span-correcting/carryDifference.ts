import {
  AutoMovieGeometryQuaternion,
  AutoMovieGeometryVector3,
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
  if (!unknowns.length) return there;
  const open = new Map<number, IAutoMovieResolvedPart.IUnknown[]>();
  for (const one of unknowns) {
    const group = open.get(one.body);
    if (group) group.push(one);
    else open.set(one.body, [one]);
  }
  const before = new Map(below.bodies.map((one) => [one.body, one]));
  const after = new Map<number, IAutoMovieResolvedPose.IBody>();
  for (const one of solved.bodies) if (open.has(one.body)) after.set(one.body, one);
  return {
    bodies: there.bodies.map((one): IAutoMovieResolvedPose.IBody => {
      const own = open.get(one.body);
      if (!own) return one;
      const from = before.get(one.body);
      const to = after.get(one.body);
      if (from === undefined || to === undefined)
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
          position: AutoMovieGeometryVector3.add(
            one.root.position,
            AutoMovieGeometryVector3.subtract(to.root.position, from.root.position),
          ),
          rotation: AutoMovieGeometryQuaternion.normalize(
            AutoMovieGeometryQuaternion.multiply(
              AutoMovieGeometryQuaternion.multiply(to.root.rotation, AutoMovieGeometryQuaternion.inverse(from.root.rotation)),
              one.root.rotation,
            ),
          ),
        },
      };
    }),
  };
}
