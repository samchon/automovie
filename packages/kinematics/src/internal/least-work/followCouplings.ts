import { AutoMovieGeometryRigRoomOperations } from "@automovie/geometry";
import type {
  IAutoMovieMotionInterval,
  IAutoMovieResolvedPieces,
  IAutoMovieResolvedRig,
  IAutoMovieResolvedStaging,
  IAutoMovieStagedCurve,
} from "@automovie/interface";

import { listLedCoordinates } from "../rig-asking/listLedCoordinates";
import { coordinateTolerance } from "./coordinateTolerance";
import { couplingCoordinates } from "./couplingCoordinates";
import { foldCurve } from "./foldCurve";
import { followLed } from "./followLed";
import { followRange } from "./followRange";
import { followRing } from "./followRing";
import { followSum } from "./followSum";
import { prepareTablePieces } from "./prepareTablePieces";
import { readKnot } from "./readKnot";
import { statedStart } from "./statedStart";

/**
 * Let the coordinates that no base names follow those that lead them through the couplings
 * of a rig.
 *
 * A table, a rod and the swing of a ball give their follower, a sum with one value its only
 * open coordinate where that counts by its own value, and a ring in a plane its two open ones. A bound of a sum
 * takes its only open coordinate along where it bears on it from the begin on. What was laid so leads others in
 * turn. Nothing is chosen: a coupling that leaves more open is met later by the correction, and
 * so is one whose answer differs from a stated start or that has none.
 *
 * @param staging Its rigs have plain couplings alone, as `engageTies` gives them.
 * @param named Coordinates that a base states.
 * @param tell Receives a coordinate and both ends of what was written of its law without a proof
 *   between the seconds at which it was read.
 * @param instants Seconds at which every fit reads its law.
 */
export function followCouplings(
  staging: IAutoMovieResolvedStaging,
  body: number,
  life: IAutoMovieMotionInterval,
  named: ReadonlySet<number>,
  laid: IJoints,
  tell?: (coordinate: number, start: number, end: number) => void,
  instants: readonly number[] = [],
): IJoints {
  const { rig } = staging.bodies[body]!;
  const { tolerance } = staging.staging;
  const joints = {
    coordinates: [...laid.coordinates],
    still: Float64Array.from(laid.still),
  };
  const near = (one: number): number => coordinateTolerance(
    rig,
    one,
    tolerance,
  );
  // Coordinates whose movement is known.
  const known: Set<number> = new Set(named);

  const follow = (
    coupling: IAutoMovieResolvedRig.ICoupling,
  ): IFollowed | null => {
    if (
      coupling.type === "sum" &&
      coupling.tables === undefined &&
      coupling.times === undefined
    ) {
      const { least, most, factors } = coupling;
      const open: number[] = Array.from(coupling.coordinates.keys()).filter(
        (slot: number): boolean => !known.has(coupling.coordinates[slot]!) && factors[slot] !== 0,
      );
      if (least !== most || open.length !== 1) return null;
      const own: number = open[0]!;
      const parts: number[] = Array.from(coupling.coordinates.keys()).filter(
        (slot: number): boolean => slot !== own,
      );
      const share = (slot: number): number => -factors[slot]! / factors[own]!;
      const moving: number[] = parts.filter(
        (slot: number): boolean => joints.coordinates[coupling.coordinates[slot]!] !== null,
      );
      const constant: number = parts
        .filter((slot: number): boolean => !moving.includes(slot))
        .reduce((sum: number, slot: number): number => sum + share(slot) * joints.still[coupling.coordinates[slot]!]!, most / factors[own]!);
      if (moving.length === 0)
        return [[coupling.coordinates[own]!, Float64Array.of(constant)]];
      return [
        [
          coupling.coordinates[own]!,
          foldCurve(
            followSum(
              moving.map(
                (slot: number) => joints.coordinates[coupling.coordinates[slot]!]!,
              ),
              moving.map(share),
              constant,
            ),
          ),
        ],
      ];
    }
    if (coupling.type !== "latch" && coupling.type !== "loop") {
      const follower: number | undefined = AutoMovieGeometryRigRoomOperations.followersOf(coupling).find(
        (one: number): boolean => !known.has(one),
      );
      if (follower === undefined) return null;
      const leaders: readonly number[] = AutoMovieGeometryRigRoomOperations.leadersOf(coupling, follower);
      if (!leaders.every((leader: number): boolean => known.has(leader)))
        return null;
      if (tablePiece === null && led.length > 1 && coupling.type === "table" && !coupling.repeats)
        tablePiece = prepareTablePieces(led);
      const own: IAutoMovieStagedCurve | Float64Array | null = followLed(
        rig,
        { coupling, follower, leaders },
        joints,
        life,
        near(follower),
        tolerance.time,
        tablePiece ?? undefined,
        (start: number, end: number): void => tell?.(follower, start, end),
        instants,
      );
      return own === null ? [] : [[follower, own]];
    }
    if (coupling.type !== "loop") return null;
    const [first, second, ...more]: readonly number[] = couplingCoordinates(rig, coupling)
      .filter((one: number): boolean => !known.has(one) && rig.coordinates[one]!.least < rig.coordinates[one]!.most);
    if (first === undefined || second === undefined || more.length > 0)
      return null;
    const both = followRing(rig, coupling, [first, second], joints, life, {
      distance: tolerance.distance,
      time: tolerance.time,
      values: [near(first), near(second)],
    }, (start: number, end: number): void => {
      tell?.(first, start, end);
      tell?.(second, start, end);
    }, instants);
    return both === null
      ? []
      : [
          [first, both[0]],
          [second, both[1]],
        ];
  };

  // Whether a coupling can be followed changes only when one of its coordinates gets known.
  const { couplings } = rig;
  const ties: Map<number, number[]> = new Map();
  for (const [index, coupling] of couplings.entries())
    for (const one of couplingCoordinates(rig, coupling)) {
      const own: number[] | undefined = ties.get(one);
      if (own === undefined) ties.set(one, [index]);
      else own.push(index);
    }
  const left: Set<number> = new Set(couplings.keys());
  const asked: Set<number> = new Set(left);
  // Sums with a range that were not asked yet with all others laid.
  const ranges: Set<number> = new Set(
    couplings.flatMap(
      (one, index) => (one.type === "sum" && one.least !== one.most
        ? [index]
        : []),
    ),
  );
  const askedRanges: Set<number> = new Set(ranges);
  let next: number = 0;
  const learn = (one: number): void => {
    known.add(one);
    for (const index of ties.get(one) ?? []) {
      if (left.has(index)) {
        asked.add(index);
        next = Math.min(next, index);
      }
      if (ranges.has(index)) askedRanges.add(index);
    }
  };
  const led = couplings.flatMap((coupling, index) =>
    listLedCoordinates({ couplings: [coupling] }).map((one) => ({
      ...one,
      index,
    })),
  );
  let waiting: number = 0;
  let tablePiece: ReturnType<typeof prepareTablePieces> | null = null;
  const pushNext = (): boolean => {
    if (askedRanges.size === 0) return false;
    for (const index of ranges) {
      if (!askedRanges.delete(index)) continue;
      const pushed: ReturnType<typeof followRange> = followRange(
        rig,
        couplings[index]!,
        (one: number): boolean => known.has(one),
        joints,
        life,
        near,
        tolerance.time,
        tell,
        instants,
      );
      if (pushed === undefined) continue;
      ranges.delete(index);
      if (pushed === null) continue;
      const [follower, curve] = pushed;
      joints.coordinates[follower] = curve;
      learn(follower);
      return true;
    }
    return false;
  };

  while (left.size > 0) {
    // The first coupling in the order of the rig that can be followed goes first.
    for (; next < couplings.length; ++next) {
      if (!asked.delete(next)) continue;
      const followed: IFollowed | null = follow(couplings[next]!);
      if (followed === null) continue;
      left.delete(next);
      const starts = ([, own]: IFollowed[number]): number => (own instanceof Float64Array
        ? own[0]!
        : readKnot.scalarValue(own, life.start, "right"));
      const agrees: boolean = followed.every((part): boolean =>
        !statedStart(staging, body, part[0]).value || Math.abs(starts(part) - joints.still[part[0]]!) <= near(part[0]));
      if (agrees)
        for (const part of followed) {
          const [one, own] = part;
          // What stands within the tolerance keeps its value to the last bit.
          if (
            own instanceof Float64Array &&
            Math.abs(own[0]! - joints.still[one]!) <= near(one)
          )
            continue;
          joints.still[one] = starts(part);
          joints.coordinates[one] = own instanceof Float64Array ? null : own;
        }
      for (const [one] of followed) learn(one);
      // What was learned may lead one that stands before this one.
      --next;
    }
    // A bound pushes only what nothing gives a value.
    if (pushNext()) continue;
    // Where nothing leads any more, a leader that nothing moves stands where it is.
    let standing: number | undefined;
    for (; waiting < led.length && standing === undefined; ++waiting) {
      const { index, follower, leaders } = led[waiting]!;
      if (left.has(index) && !known.has(follower))
        standing = leaders.find((
        leader: number,
      ): boolean => !known.has(leader));
    }
    if (standing === undefined) break;
    // The same follower may wait for another leader.
    --waiting;
    learn(standing);
  }
  return joints;
}

type IJoints = Pick<IAutoMovieResolvedPieces, "coordinates" | "still">;

/** The curve or the value of each coordinate that follows. */
type IFollowed = readonly (readonly [coordinate: number, laid: IAutoMovieStagedCurve | Float64Array])[];
