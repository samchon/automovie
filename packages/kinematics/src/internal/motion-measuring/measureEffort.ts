import {
  AutoMovieGeometryRigRoomOperations,
  AutoMovieGeometryRotationOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieQuantity,
  IAutoMovieResolvedBody,
  IAutoMovieResolvedRig,
  IAutoMovieRigStrength,
  IAutoMovieStagedBody,
} from "@automovie/interface";

import type { ICoordinateStrength } from "./ICoordinateStrength";
import type { IForceSystem } from "./IForceSystem";
import type { IGearTie } from "./IGearTie";
import type { IMeasureContext } from "./IMeasureContext";
import type { IMeasureOpen } from "./IMeasureOpen";
import type { IMeasureRange } from "./IMeasureRange";
import type { IRelationForce } from "./IRelationForce";
import type { IWeighedBody } from "./IWeighedBody";
import { actingInfluence } from "./actingInfluence";
import { bearLoads } from "./bearLoads";
import { coordinateFreedomOf } from "./coordinateFreedomOf";
import { coordinateValue } from "./coordinateValue";
import { directEffort } from "./directEffort";
import { gatherForces } from "./gatherForces";
import { heldCoordinate } from "./heldCoordinate";
import { instantRange } from "./instantRange";
import { leastShare } from "./leastShare";
import { listGearTies } from "./listGearTies";
import { missingBody } from "./missingBody";
import { nameCoordinate } from "./nameCoordinate";
import type { prepareBearingMeasure } from "./prepareBearingMeasure";
import { prepareTied } from "./prepareTied";
import type { prepareTransfers } from "./prepareTransfers";
import { rangeOf } from "./rangeOf";
import { readRelationForces } from "./readRelationForces";

/**
 * The share of their strength that some coordinates of a body need at one second.
 *
 * Where the contacts tell the forces of all its relations, each coordinate has its own
 * load. Where they do not, the loads are open, and the answer is the least share by which all
 * coordinates of the body together bear the motion. It lies between that with a pyramid of friction
 * inside the cone and that with one around it.
 *
 * What a coupling holds in place needs no strength of its own. One that holds nothing passes the load
 * of each side on to the other, by its ratio at that moment, and so does a closed loop of joints by how
 * they move each other. So those that it ties bear their loads together, and one of them that states no
 * strength gives none. Where several state one, the motion does not say who works, and the answer is the
 * least share for all of them.
 *
 * One that states no strength and gets none from another has no share. What it had to give is told where
 * the contacts tell it.
 *
 * @param rig The rig of the body with plain couplings alone, as its ties are at that second.
 * @returns Gives the share of the coordinates that are asked, or why nobody knows that of any.
 */
export function measureEffort(
  context: IMeasureContext,
  body: number,
  rig: IAutoMovieResolvedRig,
  second: number,
  side: AutoMovieCompilerSide,
  measure: ReturnType<typeof prepareBearingMeasure>,
  transfers?: ReturnType<typeof prepareTransfers>,
): IMeasureOpen | ((
  coordinates: readonly number[],
) => IMeasureRange | IMeasureOpen) {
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
  const isOpen = (coupling: number): boolean =>
    played.opened?.some((one) =>
      one.coupling === coupling &&
      (side === "left" ? one.second < second : one.second <= second)) ?? false;

  const { read, weigh } = measure.at(second, side);
  const weighed: IWeighedBody | string = weigh(body);
  if (typeof weighed === "string") return open(weighed);
  // Engaging a tie only changes the couplings. The masses and the motion are unchanged.
  const own: IWeighedBody = weighed.rig === rig ? weighed : { ...weighed, rig };
  // A loop between two pieces of a body that came apart pulls on them from outside of their joints.
  const pieceOf = (link: number): number => {
    let at: number = link;
    while (at > 0 && !own.moved.parted.has(at))
      at = resolved.rig.links[at]!.parent;
    return at;
  };
  if (resolved.rig.couplings.some((one, index) =>
    one.type === "loop" && !isOpen(index) && pieceOf(one.a.link) !== pieceOf(one.b.link)))
    return open(`force in a loop between parted links of ${resolved.id}`);
  const forces: readonly IRelationForce[] | string = readRelationForces(
    context,
    read,
    second,
    side,
    body,
    measure,
  );
  if (typeof forces === "string") return open(forces);

  const { strengthOf } = AutoMovieGeometryRigRoomOperations;
  const statedOf = (coordinate: number): IAutoMovieRigStrength | undefined =>
    coordinateFreedomOf(resolved.rig, coordinate)?.strength;
  const readCoordinate = (coordinate: number): ICoordinateStrength | null => {
    const stated: IAutoMovieRigStrength | undefined = statedOf(coordinate);
    if (!stated) return null;
    const { slides, rate } = own.moved.freedoms[coordinate]!;
    const speed: number = slides
      ? rate
      : rate * AutoMovieGeometryRotationOperations.RAD2DEG;
    const value = values[coordinate]!;
    return {
      coordinate,
      raising: strengthOf(stated, value, speed, true),
      lowering: strengthOf(stated, value, speed, false),
    };
  };
  const borne = new Set(resolved.rig.couplings.map(heldCoordinate));
  // A joint whose link came off bears nothing.
  const bearing = (coordinate: number): boolean =>
    !borne.has(coordinate) && own.moved.freedoms[coordinate] !== null;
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
    isHeld,
    isOpen,
  );
  const reach = prepareTied(ties, isHeld);
  const tiedCoordinates = new Set(
    ties.flatMap(({ coordinates }) => coordinates),
  );
  const strengthsAt = new Map<number, ICoordinateStrength | null>();
  /**
   * Whether something that couplings tie to a coordinate can take its load: a strength, or the ties
   * alone where they are as many as what they tie, because then nothing of it can move.
   */
  const isServed = (coordinate: number): boolean => {
    const reached = reach([coordinate]);
    return (
      reached.some((one) => statedOf(one) !== undefined) ||
      ties.filter(({ coordinates: tied }) => tied.some((one) => reached.includes(one))).length >= reached.length
    );
  };
  const isTied = (coordinate: number): boolean => !isHeld(coordinate) &&
    tiedCoordinates.has(coordinate);
  const influence: string | null = actingInfluence(context, [body], {
    start: second,
    end: second,
  }, side);
  const direct = influence === null
    ? bearLoads(own, resolved.fixed, forces, gravity, tolerance.distance)
    : null;
  const slight: number = ROUNDING * Math.max(
    ...own.wrenches.map(({ force }) => AutoMovieGeometryVector3.length(force)),
  );
  /** What a coordinate has to give alone, 0 where only rounding is left, or `null` where nothing tells it. */
  const needOf = (coordinate: number): IAutoMovieQuantity | null => {
    if (
      !direct ||
      isTied(coordinate) ||
      direct.open.has(rig.coordinates[coordinate]!.link)
    )
      return null;
    const load: number = Math.abs(direct.loads[coordinate]!);
    return {
      value: load <= slight ? 0 : load,
      unit: own.moved.freedoms[coordinate]!.slides ? "N" : "N*m",
    };
  };
  /** Tell that a coordinate states no strength, and what it had to give. */
  const lacking = (coordinate: number): IMeasureOpen => {
    const needed: IAutoMovieQuantity | null = needOf(coordinate);
    return {
      ...open(`strength of ${nameCoordinate(resolved.rig, coordinate)} of ${resolved.id}`),
      ...(needed && { needed }),
    };
  };
  const strengths = (
    numbers: readonly number[],
  ): readonly ICoordinateStrength[] | IMeasureOpen => {
    const found: ICoordinateStrength[] = [];
    for (const number of numbers) {
      let strength = strengthsAt.get(number);
      if (strength === undefined) {
        strength = readCoordinate(number);
        strengthsAt.set(number, strength);
      }
      if (strength) found.push(strength);
      else if (isServed(number))
        found.push({ coordinate: number, raising: 0, lowering: 0 });
      else return lacking(number);
    }
    return found;
  };
  let shared: IMeasureRange | IMeasureOpen | null = null;
  return (coordinates) => {
    const asked: readonly number[] = coordinates.filter((one) =>
      bearing(one) && (statedOf(one) !== undefined || !isHeld(one)));
    if (coordinates.length > 0 && asked.length === 0) return instantRange(0);
    const alone: readonly ICoordinateStrength[] | IMeasureOpen = strengths(
      asked.filter((one) => !isTied(one)),
    );
    if ("type" in alone) return alone;
    const together: readonly ICoordinateStrength[] | IMeasureOpen = strengths(
      reach(asked.filter(isTied)),
    );
    if ("type" in together) return together;
    if (influence !== null) return open(influence);
    if (direct?.borne) {
      const share: number | null = directEffort(
        direct.loads,
        { alone, together, ties },
        transfers,
      );
      if (share === null)
        return open(`share of the strengths of ${resolved.id} within the range of its numbers`);
      // The ties leave a part of the load to one that states nothing.
      const weak: ICoordinateStrength | undefined = share === Infinity
        ? together.find(({ coordinate }) => statedOf(coordinate) === undefined)
        : undefined;
      return weak ? lacking(weak.coordinate) : instantRange(share);
    }
    shared ??= shareOfAll();
    return shared;
  };

  /** The least share by which all coordinates of the body together bear the motion. It asks for none of them alone. */
  function shareOfAll(): IMeasureRange | IMeasureOpen {
    const free: readonly number[] = resolved.rig.coordinates.flatMap(
      ({ link }, coordinate) => (link >= 0 && !isHeld(coordinate)
        ? [coordinate]
        : []),
    );
    const all: readonly ICoordinateStrength[] | IMeasureOpen = strengths(free);
    if ("type" in all) return all;
    const system: IForceSystem | IMeasureOpen = gatherForces(
      context,
      second,
      side,
      body,
      measure,
    );
    if ("type" in system) return system;
    const pushed: string | null = actingInfluence(
      context,
      system.members.map((member) => member.body),
      { start: second, end: second },
      side,
    );
    if (pushed !== null) return open(pushed);
    const share: ReturnType<typeof leastShare> = leastShare(system, all, ties);
    if (share === null)
      return open(`contacts that can bear the movement of ${resolved.id}`);
    const { least, most } = share;
    const value: number = most < Infinity ? (least + most) / 2 : least;
    return rangeOf({ least, most, first: value, last: value }, "proof");
  }
}

/** Share of the greatest force on a link, at an arm of a metre, that the rounding of a load can reach. */
const ROUNDING: number = 1e-12;
