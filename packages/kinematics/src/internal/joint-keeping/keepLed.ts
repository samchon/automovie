import type {
  IAutoMovieResolvedPieces,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { standCurve } from "../curve-writing/standCurve";
import { coordinateTolerance } from "../least-work/coordinateTolerance";
import { followLed } from "../least-work/followLed";
import { readKnot } from "../least-work/readKnot";
import type { ITimed } from "../leg-solving/ITimed";
import type { ILedCoordinate } from "../rig-asking/ILedCoordinate";
import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { keepOpened } from "./keepOpened";
import { keepSums } from "./keepSums";
import { prescribedAt } from "./prescribedAt";
import { stopSlack } from "./stopSlack";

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
 * A range that another joint opens is no fixed stop either. Between two poses that lie within it a joint could pass
 * it, so it is held at its stop along the way of the other one.
 *
 * @param pieces One entry for each body over its whole time, as its joints are played.
 * @param tellStopped Receives the curves of a body before they were held at such a stop.
 */
export function keepLed(
  timed: Pick<ITimed, "staging" | "reads" | "schedule">,
  pieces: readonly IAutoMovieResolvedPieces[],
  tellStopped: (
    body: number,
    curves: ReadonlyMap<number, IAutoMovieStagedCurve>,
  ) => void,
): readonly IAutoMovieResolvedPieces[] {
  const { staging } = timed;
  const { tolerance } = staging.staging;
  const named: Set<number>[] = [];
  const drivers: Set<number>[] = [];
  let indexed = false;
  return pieces.map((one): IAutoMovieResolvedPieces => {
    const { body, interval } = one;
    const { rig } = staging.bodies[body]!;
    const laws: Map<number, ILedCoordinate> = new Map();
    for (const law of listLedCoordinates(rig))
      if (!laws.has(law.follower)) laws.set(law.follower, law);
    const opened: readonly number[] = [...rig.coordinates.keys()].filter((
      coordinate,
    ) => rig.coordinates[coordinate]!.by !== null);
    const sums = rig.couplings.some((law) => law.type === "sum" && law.least === law.most);
    if (laws.size === 0 && opened.length === 0 && !sums) return one;
    if (!indexed) {
      indexed = true;
      for (const { statement, coordinates } of staging.statements) {
        if (statement.type === "relation") continue;
        for (const use of coordinates)
          for (const coordinate of use.coordinates) {
            (named[use.body] ??= new Set()).add(coordinate);
            if (statement.type === "keys" ||
                (statement.type === "path" && statement.course.type === "rate" && use === coordinates[0]))
              (drivers[use.body] ??= new Set()).add(coordinate);
          }
      }
    }
    for (const coordinate of named[body] ?? []) laws.delete(coordinate);
    const driven = drivers[body];
    if (laws.size === 0 && opened.length === 0 && (!sums || !driven)) return one;

    const joints = { coordinates: [...one.coordinates], still: one.still.slice() };
    if (sums && driven) keepSums(staging, one, joints, driven, named[body]!, laws);
    const stopped: Map<number, IAutoMovieStagedCurve> = new Map();
    const settled: Set<number> = new Set();
    /** Lay one joint behind those on which it depends. */
    const settle = (coordinate: number): void => {
      if (settled.has(coordinate)) return;
      settled.add(coordinate);
      const law: ILedCoordinate | undefined = laws.get(coordinate);
      if (law !== undefined) {
        law.leaders.forEach(settle);
        follow(law);
      }
      const { by } = rig.coordinates[coordinate]!;
      if (by === null) return;
      settle(by.coordinate);
      const before: IAutoMovieStagedCurve | null = joints.coordinates[coordinate]!;
      const kept: IAutoMovieStagedCurve | Float64Array | null = keepOpened(
        by, coordinate, { ...joints, interval }, prescribedAt(timed, body, coordinate),
        coordinateTolerance(rig, coordinate, tolerance), stopSlack(rig, coordinate, tolerance),
      );
      if (kept === null) return;
      stopped.set(coordinate, before ?? standCurve("scalar", [joints.still[coordinate]!], interval));
      if (kept instanceof Float64Array) joints.still[coordinate] = kept[0]!;
      joints.coordinates[coordinate] = kept instanceof Float64Array ? null : kept;
    };
    const follow = (law: ILedCoordinate): void => {
      const { follower } = law;
      if (
        joints.coordinates[follower] === null && law.leaders.every((leader) => joints.coordinates[leader] === null)
      )
        return;
      const near: number = coordinateTolerance(rig, follower, tolerance);
      const led: IAutoMovieStagedCurve | Float64Array | null = followLed(rig, law, joints, interval, near, tolerance.time);
      if (led === null) return;
      const begin = (
        curve: IAutoMovieStagedCurve | null,
        still: number,
      ): number =>
        curve === null ? still : readKnot(curve, interval.start, "right").value[0]!;
      const [stands, value]: readonly [boolean, number] = led instanceof Float64Array ? [true, led[0]!] : [false, begin(led, 0)];
      if (
        Math.abs(value - begin(joints.coordinates[follower]!, joints.still[follower]!)) > near
      )
        return;
      joints.still[follower] = value;
      joints.coordinates[follower] = stands ? null : (led as IAutoMovieStagedCurve);
    };
    for (const coordinate of [...laws.keys(), ...opened]) settle(coordinate);
    if (stopped.size > 0) tellStopped(body, stopped);
    return { ...one, ...joints };
  });
}
