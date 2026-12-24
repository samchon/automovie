import { type AutoMovieGeometryRigRoomOperations, AutoMovieGeometryRotationOperations } from "@automovie/geometry";
import type { AutoMovieCompilerSide, IAutoMovieResolvedBody, IAutoMovieStagedBody } from "@automovie/interface";

import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IForceSystem } from "./IForceSystem";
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
import { instantRange } from "./instantRange";
import { leastShare } from "./leastShare";
import { missingBody } from "./missingBody";
import { moveBodies } from "./moveBodies";
import { nameCoordinate } from "./nameCoordinate";
import { rangeOf } from "./rangeOf";
import { readRelationForces } from "./readRelationForces";
import { readStrength } from "./readStrength";
import { weighBody } from "./weighBody";

/**
 * The share of their strength that some coordinates of a body need at one second.
 *
 * Where the motion states the forces of all its relations, each coordinate has its own
 * load. Where it does not, the contacts leave the loads open, and the answer is the least
 * share by which all coordinates of the body together bear the motion. It lies between that
 * with a pyramid of friction inside the cone and that with one around it.
 *
 * What a coupling holds in place needs no strength of its own.
 *
 * @param coordinates Those that are asked. All of them state a strength.
 */
export function measureEffort(
  context: IMeasureContext,
  body: number,
  coordinates: readonly number[],
  second: number,
  side: AutoMovieCompilerSide,
): IMeasureRange | IMeasureOpen {
  const { motion, staging } = context;
  const { gravity, tolerance } = staging.staging;
  const open = (missing: string): IMeasureOpen => ({ type: "open", missing, halve: false });
  const resolved: IAutoMovieResolvedBody = staging.bodies[body]!;
  const played: IAutoMovieStagedBody = motion.bodies[body]!;
  const absent: IMeasureOpen | null = missingBody(played, second, side);
  if (absent) return absent;
  if (resolved.rig.couplings.some(({ type }) => type === "loop")) return open(`force in a closed loop of ${resolved.id}`);

  const read: (body: number) => IMovedBody = moveBodies(motion, second, side);
  const own: IWeighedBody | string = weighBody(body, resolved, read(body), gravity);
  if (typeof own === "string") return open(own);
  const forces: readonly IRelationForce[] | string = readRelationForces(context, read, second, side, body);
  if (typeof forces === "string") return open(forces);

  const strengthOf = (coordinate: number): ICoordinateStrength | string => {
    const stated = coordinateFreedomOf(resolved.rig, coordinate)?.strength;
    if (!stated) return `strength of ${nameCoordinate(resolved.rig, coordinate)} of ${resolved.id}`;
    const { slides, rate } = own.moved.freedoms[coordinate]!;
    const speed: number = slides ? rate : rate * AutoMovieGeometryRotationOperations.RAD2DEG;
    const value: number = coordinateValue(motion, played, coordinate, second, side);
    return { coordinate, raising: readStrength(stated, value, speed, true), lowering: readStrength(stated, value, speed, false) };
  };
  const strengths = (numbers: readonly number[]): readonly ICoordinateStrength[] | string => {
    const found: ICoordinateStrength[] = [];
    for (const number of numbers) {
      const strength: ICoordinateStrength | string = strengthOf(number);
      if (typeof strength === "string") return strength;
      found.push(strength);
    }
    return found;
  };
  const borne: readonly number[] = resolved.rig.couplings.flatMap((coupling: AutoMovieGeometryRigRoomOperations.RigCoupling): readonly number[] => {
    if (coupling.type === "sum") return coupling.holds === undefined ? [] : [coupling.holds];
    return (coupling.type === "table" || coupling.type === "rod") && coupling.holds ? [coupling.follower] : [];
  });
  const bearing = (coordinate: number): boolean => !borne.includes(coordinate);
  if (coordinates.length > 0 && !coordinates.some(bearing)) return instantRange(0);
  const asked: readonly ICoordinateStrength[] | string = strengths(coordinates.filter(bearing));
  if (typeof asked === "string") return open(asked);
  const influence: string | null = actingInfluence(context, [body], { start: second, end: second });
  if (influence !== null) return open(influence);
  const direct: number | null = directEffort(own, resolved.fixed, forces, asked, gravity, tolerance.distance);
  if (direct !== null) return instantRange(direct);

  // A locked coordinate is held by its bounds and needs no strength.
  const free: readonly number[] = resolved.rig.coordinates.flatMap(({ least, link, most }, coordinate) => (link >= 0 && least < most && bearing(coordinate) ? [coordinate] : []));
  const all: readonly ICoordinateStrength[] | string = strengths(free);
  if (typeof all === "string") return open(all);
  const system: IForceSystem | IMeasureOpen = gatherForces(context, read, second, side, body);
  if ("type" in system) return system;
  const pushed: string | null = actingInfluence(context, system.members.map((member) => member.body), { start: second, end: second });
  if (pushed !== null) return open(pushed);
  const least: number | null = leastShare(system, all, true);
  if (least === null) return open(`contacts that can bear the movement of ${resolved.id}`);
  const most: number = Math.max(least, leastShare(system, all, false) ?? Infinity);
  const value: number = most < Infinity ? (least + most) / 2 : least;
  return rangeOf({ least, most, first: value, last: value }, "proof");
}
