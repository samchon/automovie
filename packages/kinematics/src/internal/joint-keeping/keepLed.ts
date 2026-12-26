import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { followLed } from "../least-work/followLed";
import { readKnot } from "../least-work/readKnot";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";

/**
 * Lay what a coupling leads along its leaders, wherever these have been led by a target or a correction.
 *
 * A solve gives leader and follower values that agree, but each of them goes to its value on a way of
 * its own, and a bent law does not hold between two such ways. So a follower is no freedom of the
 * movement: its value is read from its leaders, as a body with joints in reduced coordinates has it.
 *
 * A follower that a statement names keeps its way, and so does one that begins beside its law. What is
 * missed there is left to the solve.
 *
 * @param pieces One entry for each body over its whole time, as its joints are played.
 */
export function keepLed(
  { staging }: Pick<ITimed, "staging">,
  pieces: readonly IAutoMovieResolvedPieces[],
): readonly IAutoMovieResolvedPieces[] {
  const { tolerance } = staging.staging;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { body, interval } = one;
    const { rig } = staging.bodies[body]!;
    const laws: Map<number, ILedCoordinate> = new Map();
    for (const law of listLedCoordinates(rig))
      if (!laws.has(law.follower)) laws.set(law.follower, law);
    if (laws.size === 0) return one;
    for (const { statement, coordinates } of staging.statements)
      if (statement.type !== "relation")
        for (const use of coordinates)
          if (use.body === body) for (const named of use.coordinates) laws.delete(named);

    const joints = { coordinates: [...one.coordinates], still: one.still.slice() };
    const lay = (follower: number): void => {
      const law: ILedCoordinate | undefined = laws.get(follower);
      if (law === undefined) return;
      // Each law is laid once, behind those that give it its leaders.
      laws.delete(follower);
      law.leaders.forEach(lay);
      if (joints.coordinates[follower] === null && law.leaders.every((leader) => joints.coordinates[leader] === null)) return;
      const near: number = coordinateTolerance(rig, follower, tolerance);
      const led: IAutoMovieStagedCurve | Float64Array | null = followLed(rig, law, joints, interval, near, tolerance.time);
      if (led === null) return;
      const begin = (curve: IAutoMovieStagedCurve | null, still: number): number =>
        curve === null ? still : readKnot(curve, interval.start, "right").value[0]!;
      const [stands, value]: readonly [boolean, number] = led instanceof Float64Array ? [true, led[0]!] : [false, begin(led, 0)];
      if (Math.abs(value - begin(joints.coordinates[follower]!, joints.still[follower]!)) > near) return;
      joints.still[follower] = value;
      joints.coordinates[follower] = stands ? null : (led as IAutoMovieStagedCurve);
    };
    for (const follower of [...laws.keys()]) lay(follower);
    return { ...one, ...joints };
  });
}
