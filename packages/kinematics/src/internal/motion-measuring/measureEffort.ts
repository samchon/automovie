import {
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRotationOperations,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IForceSystem } from "./IForceSystem";
import type { IGearTie } from "./IGearTie";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IMovedBody } from "./IMovedBody";
import type { IRelationForce } from "./IRelationForce";
import type { IWeighedBody } from "./IWeighedBody";
import { actingInfluence } from "./actingInfluence";
import { coordinateFreedomOf } from "./coordinateFreedomOf";
import { coordinateValue } from "./coordinateValue";
import { directEffort } from "./directEffort";
import { gatherForces } from "./gatherForces";
import { heldCoordinate } from "./heldCoordinate";
import { instantRange } from "./instantRange";
import { leastShare } from "./leastShare";
import { listGearTies } from "./listGearTies";
import { missingBody } from "./missingBody";
import { moveBodies } from "./moveBodies";
import { nameCoordinate } from "./nameCoordinate";
import { rangeOf } from "./rangeOf";
import { reachTied } from "./reachTied";
import { readRelationForces } from "./readRelationForces";
import { weighBody } from "./weighBody";

/**
 * The share of their strength that some coordinates of a body need at one second.
 *
 * Where the contacts tell the forces of all its relations, each coordinate has its own
 * load. Where they do not, the loads are open, and the answer is the least share by which all coordinates of the body together bear the motion. It lies between that
 * with a pyramid of friction inside the cone and that with one around it.
 *
 * What a coupling holds in place needs no strength of its own. One that holds nothing passes the load
 * of each side on to the other, by its ratio at that moment. So those that it ties bear their loads
 * together, and one of them that states no strength gives none. Where several state one, the
 * motion does not say who works, and the answer is the least share for all of them.
 *
 * @param rig The rig of the body with plain couplings alone, as its ties are at that second.
 * @param coordinates Those that are asked. All of them state a strength.
 */
export function measureEffort(
  context: IMeasureContext,
  body: number,
  rig: IAutoMovieResolvedRig,
  coordinates: readonly number[],
  second: number,
  side: AutoMovieCompilerSide,
): IMeasureRange | IMeasureOpen {
  const { motion, staging } = context;
  const { gravity, tolerance } = staging.staging;
  const open = (missing: string): IMeasureOpen => ({
    type: "open",
    missing,
    halve: false,
  });
  const resolved: IAutoMovieResolvedBody = { ...staging.bodies[body]!, rig };
  const played: IAutoMovieStagedBody = motion.bodies[body]!;
  const absent: IMeasureOpen | null = missingBody(played, second, side);
  if (absent) return absent;
  if (resolved.rig.couplings.some(({ type }) => type === "loop"))
    return open(`force in a closed loop of ${resolved.id}`);

  const read: (body: number) => IMovedBody = moveBodies(motion, second, side);
  const own: IWeighedBody | string = weighBody(
    body,
    resolved,
    read(body),
    gravity,
  );
  if (typeof own === "string") return open(own);
  const forces: readonly IRelationForce[] | string = readRelationForces(
    context,
    read,
    second,
    side,
    body,
  );
  if (typeof forces === "string") return open(forces);

  const { strengthOf } = AutoMovieGeometryRigRoomOperations;
  const readCoordinate = (coordinate: number): ICoordinateStrength | string => {
    const stated = coordinateFreedomOf(resolved.rig, coordinate)?.strength;
    if (!stated)
      return `strength of ${nameCoordinate(resolved.rig, coordinate)} of ${resolved.id}`;
    const { slides, rate } = own.moved.freedoms[coordinate]!;
    const speed: number = slides
      ? rate
      : rate * AutoMovieGeometryRotationOperations.RAD2DEG;
    const value: number = coordinateValue(
      motion,
      played,
      coordinate,
      second,
      side,
    );
    return {
      coordinate,
      raising: strengthOf(stated, value, speed, true),
      lowering: strengthOf(stated, value, speed, false),
    };
  };
  const borne: readonly (number | null)[] = resolved.rig.couplings.map(
    heldCoordinate,
  );
  // A joint whose link came off bears nothing.
  const bearing = (coordinate: number): boolean =>
    !borne.includes(coordinate) && own.moved.freedoms[coordinate] !== null;
  // A locked coordinate is held by its bounds and needs no strength.
  const isHeld = (coordinate: number): boolean => {
    const { least, most } = resolved.rig.coordinates[coordinate]!;
    return least >= most || !bearing(coordinate);
  };
  const values: Float64Array = Float64Array.from(
    resolved.rig.coordinates,
    (_, coordinate) => coordinateValue(motion, played, coordinate, second, side),
  );
  const ties: readonly IGearTie[] = listGearTies(
    resolved.rig,
    own.moved,
    values,
  );
  /** Whether something that a coupling ties to a coordinate can take its load. */
  const isServed = (coordinate: number): boolean => {
    const reached: readonly number[] = reachTied(ties, [coordinate], isHeld);
    return (
      reached.some((one) => coordinateFreedomOf(resolved.rig, one)?.strength !== undefined) ||
      ties.some(({ coordinates: tied }) => tied.some(isHeld) && tied.some((
        one,
      ) => reached.includes(one)))
    );
  };
  const strengths = (
    numbers: readonly number[],
  ): readonly ICoordinateStrength[] | string => {
    const found: ICoordinateStrength[] = [];
    for (const number of numbers) {
      const strength: ICoordinateStrength | string = readCoordinate(number);
      if (typeof strength !== "string") found.push(strength);
      else if (isServed(number))
        found.push({ coordinate: number, raising: 0, lowering: 0 });
      else return strength;
    }
    return found;
  };
  if (coordinates.length > 0 && !coordinates.some(bearing))
    return instantRange(0);
  const isTied = (coordinate: number): boolean => !isHeld(coordinate) &&
    ties.some((
    tie,
  ) => tie.coordinates.includes(coordinate));
  const asked: readonly number[] = coordinates.filter(bearing);
  const alone: readonly ICoordinateStrength[] | string = strengths(
    asked.filter((one) => !isTied(one)),
  );
  if (typeof alone === "string") return open(alone);
  const together: readonly ICoordinateStrength[] | string = strengths(
    reachTied(ties, asked.filter(isTied), isHeld),
  );
  if (typeof together === "string") return open(together);
  const influence: string | null = actingInfluence(context, [body], {
    start: second,
    end: second,
  });
  if (influence !== null) return open(influence);
  const direct: number | null = directEffort(
    own,
    resolved.fixed,
    forces,
    { alone, together, ties },
    gravity,
    tolerance.distance,
  );
  if (direct !== null) return instantRange(direct);

  const free: readonly number[] = resolved.rig.coordinates.flatMap(
    ({ link }, coordinate) => (link >= 0 && !isHeld(coordinate)
      ? [coordinate]
      : []),
  );
  const all: readonly ICoordinateStrength[] | string = strengths(free);
  if (typeof all === "string") return open(all);
  const system: IForceSystem | IMeasureOpen = gatherForces(
    context,
    read,
    second,
    side,
    body,
  );
  if ("type" in system) return system;
  const pushed: string | null = actingInfluence(
    context,
    system.members.map((member) => member.body),
    { start: second, end: second },
  );
  if (pushed !== null) return open(pushed);
  const least: number | null = leastShare(system, all, ties, true);
  if (least === null)
    return open(`contacts that can bear the movement of ${resolved.id}`);
  const most: number = Math.max(
    least,
    leastShare(system, all, ties, false) ?? Infinity,
  );
  const value: number = most < Infinity ? (least + most) / 2 : least;
  return rangeOf({ least, most, first: value, last: value }, "proof");
}
