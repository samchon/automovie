import {
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedPart,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedPose,
  IAutoMovieResolvedStaging,
  IAutoMovieStagingResult,
} from "@automovie/interface";

import { readPose } from "../frame-moving/readPose";
import type { ITimed } from "../leg-solving/ITimed";
import type { ISolvedKnot } from "./ISolvedKnot";

/** Read a held correction at its source and carry it to a full starting pose. */
export function carryHeldPose(
  { passes, staging, schedule }: ITimed,
  pieces: readonly IAutoMovieResolvedPieces[],
  unknowns: readonly IAutoMovieResolvedPart.IUnknown[],
  from: ISolvedKnot,
  second: number,
): IAutoMovieStagingResult<IAutoMovieResolvedPose> {
  const poseAt = (at: number, bodies: Iterable<number>) => readPose({
    passes, staging, pieces, bodies, second: at,
    side: at === schedule.seconds[1] ? "left" : "right",
  });
  // The solve needs a complete starting pose, including passive bodies.
  // The earlier offset only needs the open bodies and their holder chains.
  const there = poseAt(from.second, unknowns.map(({ body }) => body));
  if (!there.success) return there;
  const here = poseAt(second, staging.bodies.keys());
  if (!here.success) return here;
  return {
    success: true,
    value: carryDifference(staging, unknowns, there.value, from.pose, here.value),
  };
}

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
