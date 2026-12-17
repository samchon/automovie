import type { IAutoMovieAffordanceCoupling } from "@automovie/interface";

/**
 * A joint's travel over that of the sliding one that has to pass it first.
 *
 * Between its rows a table is read as a joint equality of MuJoCo `da8449a12f`
 * reads a `mjEQ_JOINT` polynomial of the first degree
 * (`src/engine/engine_core_constraint.c`, `mj_instantiateEquality`): one
 * position is a linear function of the other.
 *
 * @param passed Where the leader passes it, in the leader's travel.
 * @param over How far the leader goes from there to the full travel.
 * @param full The joint's full travel.
 * @param range The leader's least and greatest travel.
 * @throws {Error} If the leader has already passed it at rest or never does.
 */
export function couplePassing(
  passed: number,
  over: number,
  full: number,
  [least, most]: readonly [least: number, most: number],
): IAutoMovieAffordanceCoupling.IPoint[] {
  if (!(over > 0 && over < Infinity))
    throw new Error(`it cannot open over ${over} m`);
  if (!(passed >= 0 && passed < most))
    throw new Error(
      `the point meets its plane at a travel of ${passed}, which lies outside 0 to ${most}`,
    );
  const end: number = Math.min(most, passed + over);
  return [
    ...(least < passed ? [{ leader: least, follower: 0 }] : []),
    { leader: passed, follower: 0 },
    { leader: end, follower: full },
    ...(end < most ? [{ leader: most, follower: full }] : []),
  ];
}
