import {
  AutoMovieGeometryRigPoseOperations,
  AutoMovieGeometryRigReadingOperations,
} from "@automovie/geometry";
import type {
  IAutoMovieResolvedCoordinate,
  IAutoMovieResolvedLink,
  IAutoMovieResolvedRig,
  IAutoMovieRig,
} from "@automovie/interface";

import { textsOf } from "./textsOf";
import { withoutFollowers } from "./withoutFollowers";

/**
 * Leave the links that only follow out of an admitted rig, with their joints and couplings.
 *
 * What a solve opens, a motion stores and a box encloses then grows with what a body can do, and
 * not with how many things its drive carries along. The whole rig stays beside it, and whoever
 * reads a frame places the rest from its leaders.
 *
 * @param keep Ids of links and joints that a staging names. Those stay, and so do their leaders.
 * @param read Reads the shorter rig. `null` when it cannot, and the rig then stays as it is.
 */
export function leaveFollowers(
  given: IAutoMovieResolvedRig,
  keep: readonly string[],
  read: (rig: IAutoMovieRig) => IAutoMovieResolvedRig | null,
): IAutoMovieResolvedRig {
  const { links: declared, joints = [], couplings: ties = [] } = given.rig;
  // What a rig says of itself, its links, joints and couplings is read by its structure.
  const uses: readonly unknown[] = Object.entries(given.rig).flatMap(
    ([key, value]) =>
      ["id", "type", "location", "links", "joints", "couplings", "controls"].includes(key)
        ? []
        : [value],
  );
  const names: Set<string> = textsOf(uses);
  for (const id of keep) names.add(id);
  const gone: AutoMovieGeometryRigPoseOperations.IRigFollowers = AutoMovieGeometryRigPoseOperations.listPureFollowers(
    given,
    names,
  );
  if (gone.links.length === 0) return given;
  const ids: ReadonlySet<string> = new Set(
    gone.links.map((link) => given.links[link]!.id),
  );
  const laws: ReadonlySet<number> = new Set(gone.couplings);
  const rig: IAutoMovieRig = {
    ...given.rig,
    links: declared.filter(({ id }) => !ids.has(id)),
    joints: joints.filter(({ child }) => !ids.has(child)),
    couplings: ties.filter((_, index) => !laws.has(index)),
  };
  const kept: IAutoMovieResolvedRig | null = read(rig);
  if (kept === null) return given;

  const moved: readonly number[] = given.coordinates.flatMap(
    ({ link }, index) =>
      link >= 0 && ids.has(given.links[link]!.id) ? [index] : [],
  );
  const linkNumbers: ReadonlyMap<string, number> = new Map([
    ...kept.links.map(({ id }, link) => [id, link] as const),
    ...gone.links.map((link, index) => [given.links[link]!.id, kept.links.length + index] as const),
  ]);
  const linkOf = (link: number): number => (link < 0
    ? -1
    : linkNumbers.get(given.links[link]!.id)!);
  const own: ReadonlyMap<string, readonly number[]> =
    AutoMovieGeometryRigReadingOperations.groupRigNumbers(kept.coordinates);
  const numbers: Int32Array = Int32Array.from(given.coordinates, (
    { of, axis },
  ) =>
    own.get(of)?.find((one) => kept.coordinates[one]!.axis === axis) ?? -1);
  moved.forEach((one, index): void => {
    numbers[one] = kept.coordinates.length + index;
  });
  const numberOf = (coordinate: number): number => (coordinate < 0
    ? -1
    : numbers[coordinate]!);
  const goneJoints = gone.links.map(
    (link) => joints[given.links[link]!.joint]!,
  );
  return {
    ...kept,
    ...(given.structure !== undefined && { structure: given.structure }),
    digest: withoutFollowers(given.digest, [...ids]),
    whole: {
      digest: given.digest,
      first: {
        link: kept.links.length,
        coordinate: kept.coordinates.length,
        coupling: kept.couplings.length,
      },
      rig: {
        ...rig,
        links: [...rig.links, ...declared.filter(({ id }) => ids.has(id))],
        joints: [...rig.joints!, ...goneJoints],
        couplings: [...rig.couplings!, ...gone.couplings.map((index) => ties[index]!)],
      },
      links: [
        ...kept.links,
        ...gone.links.map((link, index): IAutoMovieResolvedLink => {
          const own: IAutoMovieResolvedLink = given.links[link]!;
          return {
            ...own,
            parent: linkOf(own.parent),
            last: linkOf(own.last),
            joint: rig.joints!.length + index,
            first: numberOf(own.first),
          };
        }),
      ],
      coordinates: [
        ...kept.coordinates,
        ...moved.map((index): IAutoMovieResolvedCoordinate => {
          const own: IAutoMovieResolvedCoordinate = given.coordinates[index]!;
          return { ...own, link: linkOf(own.link) };
        }),
      ],
      couplings: [
        ...kept.couplings,
        ...gone.couplings.map((index) => renumber(given.couplings[index]!, numberOf)),
      ],
    },
  };
}

/** Write the numbers of the longer rig into a coupling that gives a coordinate its value. */
function renumber(
  coupling: IAutoMovieResolvedRig.ICoupling,
  numberOf: (coordinate: number) => number,
): IAutoMovieResolvedRig.ICoupling {
  switch (coupling.type) {
    case "sum":
      return {
        ...coupling,
        coordinates: coupling.coordinates.map(numberOf),
        ...(coupling.times && { times: coupling.times.map(numberOf) }),
        ...(coupling.holds !== undefined && { holds: numberOf(coupling.holds) }),
      };
    case "swing":
      return {
        ...coupling,
        ball: numberOf(coupling.ball),
        follower: numberOf(coupling.follower),
      };
    case "table":
    case "rod":
      return {
        ...coupling,
        leader: numberOf(coupling.leader),
        follower: numberOf(coupling.follower),
      };
    // Neither gives a coordinate its value, so neither follows.
    case "latch":
    case "loop":
      return coupling;
  }
}
