import type {
  AutoMovieVector3Tuple,
  IAutoMovieQuaternion,
  IAutoMovieRigAxis,
  IAutoMovieRigJoint,
  IAutoMovieRigRange,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryVector3 } from "../../math/algebra/AutoMovieGeometryVector3";
import { followerOf } from "../rig-room/followerOf";
import { leadersOf } from "../rig-room/leadersOf";
import { roomOf } from "../rig-room/roomOf";
import { vectorOfTurn } from "../rotation-vector/vectorOfTurn";
import { prepareSplitSwingTwist } from "../rotation/prepareSplitSwingTwist";
import {
  inverse,
  multiply,
  prepareAxisAngle,
  rotateVector,
} from "../rotation/quaternion";
import { RAD2DEG } from "../rotation/quaternion/RAD2DEG";
import { solve3 } from "../vectors/tuple3/solve3";
import type { INumberedRig } from "./INumberedRig";
import { linkPlace } from "./linkPlace";
import { linkTurn } from "./linkTurn";
import { listRigFollowers } from "./listRigFollowers";
import { nearTurn } from "./nearTurn";
import { orderFollowers } from "./orderFollowers";
import { readAxisTurns } from "./readAxisTurns";

const IDENTITY: IAutoMovieQuaternion = { x: 0, y: 0, z: 0, w: 1 };

/**
 * Prepare the reading of the values of a joint off the places of its link and the parent of it.
 *
 * It is the way back of `placeLinks`. An axis that follows others is left out, since they tell its
 * value; its coupled turn or slide is factored out from the link's transform before reading the
 * free axes so round-tripping through `prepareRigPoser.pose` reproduces the same link frames.
 * Turns are read about up to three axes and slides along up to three, which need not be square to
 * each other. What the joint cannot make is left out, as the nearest place would. A turn and the
 * twist of a ball are read in their range where a round more or less brings them there.
 *
 * @returns Reads the joint that leads to a link, by the number of the link and what `placeLinks`
 *   wrote. It gives the number and the value of each coordinate, and nothing for the root.
 */
export function prepareJointValues(
  rig: INumberedRig,
  followers: readonly number[] = listRigFollowers(rig, new Set()),
): (link: number, frames: ArrayLike<number>) => readonly IRead[] {
  const followerSet: ReadonlySet<number> = new Set(
    followers.filter((one) => one >= 0),
  );
  const couplingOf: ReadonlyMap<number, number> = new Map(
    followers.flatMap((follower, index) => (follower >= 0
      ? [[follower, index] as const]
      : [])),
  );
  const restValues: Float64Array = Float64Array.from(
    rig.coordinates,
    ({ rest }) => rest,
  );
  const linkHasFollowers: readonly boolean[] = rig.links.map(
    ({ first, count }) => {
      for (let coord: number = first; coord < first + count; ++coord) {
        if (followerSet.has(coord)) return true;
      }
      return false;
    },
  );
  const plans: (ILinkPlan | undefined)[] = [];
  return (link, frames): readonly IRead[] => {
    const plan = linkHasFollowers[link]
      ? (plans[link] ??= buildPlan(rig, followers, followerSet, couplingOf, link))
      : null;
    if (plan === null) return readJoint(rig, followerSet, link, frames, null);
    return resolveWithPlan(
      rig,
      followers,
      followerSet,
      linkHasFollowers,
      restValues,
      plan,
      link,
      frames,
    );
  };
}

/** Change below which same-link or cyclic coupling iteration has converged. */
const SETTLED: number = 1e-12;

/** Maximum fixed-point passes for same-link or mutually coupled follower joints. */
const MAX_PASSES: number = 32;

type IRead = readonly [coordinate: number, value: number];

interface ILinkPlan {
  readonly couplings: readonly number[];
  readonly hasCouplingRing: boolean;
  readonly acyclicLinks: readonly { readonly link: number; readonly selfCoupled: boolean }[];
  readonly cyclicLinks: readonly number[];
}

function buildPlan(
  rig: INumberedRig,
  followers: readonly number[],
  followerSet: ReadonlySet<number>,
  couplingOf: ReadonlyMap<number, number>,
  targetLink: number,
): ILinkPlan {
  const depsOfFollower = (follower: number): readonly number[] => {
    const couplingIndex: number = couplingOf.get(follower)!;
    const { by, motion, link } = rig.coordinates[follower]!;
    return [
      ...leadersOf(rig.couplings[couplingIndex]!, follower),
      ...(by ? [by.coordinate] : []),
      ...(motion === "twist" ? [rig.links[link]!.first, rig.links[link]!.first + 1] : []),
    ];
  };

  const neededCouplings: Set<number> = new Set();
  const neededLinks: Set<number> = new Set([targetLink]);
  const visitedFollowers: Set<number> = new Set();
  const visitedLinks: Set<number> = new Set();

  const visitFollower = (follower: number): void => {
    if (visitedFollowers.has(follower)) return;
    visitedFollowers.add(follower);
    const couplingIndex: number | undefined = couplingOf.get(follower);
    if (couplingIndex === undefined) return;
    neededCouplings.add(couplingIndex);
    for (const dep of depsOfFollower(follower)) {
      if (couplingOf.has(dep)) visitFollower(dep);
      else {
        const depLink: number = rig.coordinates[dep]!.link;
        if (depLink >= 0) visitLink(depLink);
      }
    }
  };

  const visitLink = (oneLink: number): void => {
    neededLinks.add(oneLink);
    if (visitedLinks.has(oneLink)) return;
    visitedLinks.add(oneLink);
    const { first, count } = rig.links[oneLink]!;
    for (let coord: number = first; coord < first + count; ++coord) {
      if (followerSet.has(coord)) visitFollower(coord);
    }
  };

  visitLink(targetLink);

  const waits: readonly (ReadonlySet<number> | null)[] = rig.couplings.map(
    (_, index) => {
      if (!neededCouplings.has(index)) return null;
      const follower: number = followers[index]!;
      return new Set(
        depsOfFollower(follower).filter((one) => {
          const depCoupling: number | undefined = couplingOf.get(one);
          return depCoupling !== undefined && neededCouplings.has(depCoupling);
        }),
      );
    },
  );
  const orderedCouplings: readonly number[] = orderFollowers(followers, waits);
  const hasCouplingRing: boolean = orderedCouplings.length <
    neededCouplings.size;
  const couplings: number[] = [...orderedCouplings];
  if (hasCouplingRing) {
    for (const index of neededCouplings) {
      if (!couplings.includes(index)) couplings.push(index);
    }
  }

  const upstreamOf: Map<number, Set<number>> = new Map();
  const selfCoupledSet: Set<number> = new Set();
  for (const oneLink of neededLinks) {
    const up: Set<number> = new Set();
    const seen: Set<number> = new Set();
    const stack: number[] = [];
    const { first, count } = rig.links[oneLink]!;
    for (let coord: number = first; coord < first + count; ++coord) {
      if (followerSet.has(coord)) stack.push(coord);
    }
    while (stack.length > 0) {
      const follower: number = stack.pop()!;
      if (seen.has(follower)) continue;
      seen.add(follower);
      for (const dep of depsOfFollower(follower)) {
        if (couplingOf.has(dep)) stack.push(dep);
        else {
          const depLink: number = rig.coordinates[dep]!.link;
          if (depLink < 0) continue;
          if (depLink === oneLink) selfCoupledSet.add(oneLink);
          else if (neededLinks.has(depLink)) up.add(depLink);
        }
      }
    }
    upstreamOf.set(oneLink, up);
  }

  const indegree: Map<number, number> = new Map();
  const downstream: Map<number, number[]> = new Map();
  for (const oneLink of neededLinks) {
    const up: Set<number> = upstreamOf.get(oneLink)!;
    indegree.set(oneLink, up.size);
    for (const depLink of up) {
      const list: number[] | undefined = downstream.get(depLink);
      if (list) list.push(oneLink);
      else downstream.set(depLink, [oneLink]);
    }
  }

  const ready: number[] = [];
  for (const oneLink of neededLinks) {
    if (indegree.get(oneLink) === 0) ready.push(oneLink);
  }
  const acyclicLinks: { readonly link: number; readonly selfCoupled: boolean }[] = [];
  for (let head: number = 0; head < ready.length; ++head) {
    const current: number = ready[head]!;
    acyclicLinks.push({
      link: current,
      selfCoupled: selfCoupledSet.has(current),
    });
    for (const next of downstream.get(current) ?? []) {
      const remaining: number = indegree.get(next)! - 1;
      indegree.set(next, remaining);
      if (remaining === 0) ready.push(next);
    }
  }
  const acyclicSet: Set<number> = new Set(
    acyclicLinks.map((entry) => entry.link),
  );
  const cyclicLinks: readonly number[] = [...neededLinks].filter(
    (oneLink) => !acyclicSet.has(oneLink),
  );

  return { couplings, hasCouplingRing, acyclicLinks, cyclicLinks };
}

function resolveWithPlan(
  rig: INumberedRig,
  followers: readonly number[],
  followerSet: ReadonlySet<number>,
  linkHasFollowers: readonly boolean[],
  restValues: Float64Array,
  plan: ILinkPlan,
  targetLink: number,
  frames: ArrayLike<number>,
): readonly IRead[] {
  const values: Float64Array = new Float64Array(restValues);
  let targetReads: readonly IRead[] = [];

  const evalCouplings = (): boolean => {
    const passes: number = plan.hasCouplingRing ? plan.couplings.length + 1 : 1;
    let anyChanged: boolean = false;
    for (let pass: number = 0; pass < passes; ++pass) {
      let changed: boolean = false;
      for (const couplingIndex of plan.couplings) {
        const follower: number = followers[couplingIndex]!;
        const follow = followerOf(
          rig,
          rig.couplings[couplingIndex]!,
          follower,
          values,
        );
        if (follow === null) continue;
        const { least, most }: IAutoMovieRigRange = roomOf(
          rig,
          follower,
          values,
        );
        const next: number = Math.min(most, Math.max(least, follow.value));
        if (Math.abs(next - values[follower]!) > SETTLED) {
          changed = true;
          anyChanged = true;
        }
        values[follower] = next;
      }
      if (!changed) break;
    }
    return anyChanged;
  };

  const applyReads = (reads: readonly IRead[]): number => {
    let maxDelta: number = 0;
    for (const [coordinate, value] of reads) {
      const delta: number = Math.abs(value - values[coordinate]!);
      if (delta > maxDelta) maxDelta = delta;
      values[coordinate] = value;
    }
    return maxDelta;
  };

  for (const { link: current, selfCoupled } of plan.acyclicLinks) {
    if (linkHasFollowers[current]) evalCouplings();
    if (current !== targetLink && !hasLinkFrame(rig, current, frames)) continue;
    let reads: readonly IRead[] = readJoint(
      rig,
      followerSet,
      current,
      frames,
      values,
    );
    applyReads(reads);
    if (selfCoupled) {
      for (let pass: number = 0; pass < MAX_PASSES; ++pass) {
        if (!evalCouplings()) break;
        reads = readJoint(rig, followerSet, current, frames, values);
        const delta: number = applyReads(reads);
        if (delta <= SETTLED) break;
      }
    }
    if (current === targetLink) targetReads = reads;
  }

  if (plan.cyclicLinks.length > 0) {
    for (let pass: number = 0; pass < MAX_PASSES; ++pass) {
      const followerChanged: boolean = evalCouplings();
      let maxDelta: number = 0;
      for (const current of plan.cyclicLinks) {
        if (current !== targetLink && !hasLinkFrame(rig, current, frames))
          continue;
        const reads: readonly IRead[] = readJoint(
          rig,
          followerSet,
          current,
          frames,
          values,
        );
        const delta: number = applyReads(reads);
        if (delta > maxDelta) maxDelta = delta;
        if (current === targetLink) targetReads = reads;
      }
      if (!followerChanged && maxDelta <= SETTLED) break;
    }
  }

  return targetReads;
}

function hasLinkFrame(
  rig: INumberedRig,
  link: number,
  frames: ArrayLike<number>,
): boolean {
  const { parent } = rig.links[link]!;
  if (parent < 0) return false;
  return hasQuaternion(frames, parent) && hasQuaternion(frames, link);
}

function hasQuaternion(frames: ArrayLike<number>, link: number): boolean {
  const base: number = 7 * link + 3;
  if (base + 3 >= frames.length) return false;
  const x: number = frames[base]!;
  const y: number = frames[base + 1]!;
  const z: number = frames[base + 2]!;
  const w: number = frames[base + 3]!;
  return x * x + y * y + z * z + w * w > 1e-12;
}

function readJoint(
  rig: INumberedRig,
  followers: ReadonlySet<number>,
  link: number,
  frames: ArrayLike<number>,
  values: Float64Array | null,
): readonly IRead[] {
  const { parent, joint, first } = rig.links[link]!;
  if (parent < 0 || first < 0) return [];
  const { frame, motion }: IAutoMovieRigJoint = rig.rig.joints![joint]!;
  const from: IAutoMovieQuaternion = multiply(
    linkTurn(frames, parent),
    frame.rotation,
  );
  const turn: IAutoMovieQuaternion = multiply(
    inverse(from),
    linkTurn(frames, link),
  );
  if (motion.type === "ball") {
    const { axis, side, twist: free } = motion;
    const { swing, twist } = prepareSplitSwingTwist(axis)(turn);
    const bent: IAutoMovieVector3 = turnVectorOf(swing);
    const reads: readonly IRead[] = [
      [first, AutoMovieGeometryVector3.dot(bent, side)],
      [first + 1, AutoMovieGeometryVector3.dot(bent, AutoMovieGeometryVector3.cross(axis, side))],
      [first + 2, nearTurn(free, AutoMovieGeometryVector3.dot(turnVectorOf(twist), axis))],
    ];
    return followers.size === 0
      ? reads
      : reads.filter(([number]) => !followers.has(number));
  }

  const turns: { readonly axis: IAutoMovieRigAxis; readonly number: number }[] = [];
  let leading: IAutoMovieQuaternion = IDENTITY;
  let trailing: IAutoMovieQuaternion = IDENTITY;
  for (let index: number = 0; index < motion.axes.length; ++index) {
    const axis: IAutoMovieRigAxis = motion.axes[index]!;
    if (axis.motion !== "turn") continue;
    const number: number = first + index;
    if (followers.has(number)) {
      if (values === null) continue;
      const step: IAutoMovieQuaternion = prepareAxisAngle(axis.direction)(
        values[number]!,
      );
      if (turns.length === 0) leading = multiply(leading, step);
      else trailing = multiply(trailing, step);
    } else if (turns.length < 3) {
      turns.push({
        axis:
          trailing === IDENTITY
            ? axis
            : { ...axis, direction: AutoMovieGeometryVector3.normalize(rotateVector(trailing, axis.direction)) },
        number,
      });
    }
  }
  let freeTurn: IAutoMovieQuaternion = turn;
  if (leading !== IDENTITY) freeTurn = multiply(inverse(leading), freeTurn);
  if (trailing !== IDENTITY) freeTurn = multiply(freeTurn, inverse(trailing));
  const angles: readonly number[] =
    turns.length === 0
      ? []
      : readAxisTurns(
          turns.map(({ axis }) => axis),
          freeTurn,
        );
  const slides = motion.axes
    .flatMap((axis, index) =>
      axis.motion === "slide" && !followers.has(first + index)
        ? [{ axis, number: first + index }]
        : [],
    )
    .slice(0, 3);
  if (slides.length === 0)
    return turns.map(({ number }, index) => [number, angles[index]!]);

  // A slide goes along its direction as every turn before it (free or following) has turned it.
  const start: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
    linkPlace(frames, parent),
    rotateVector(linkTurn(frames, parent), frame.position),
  );
  let remainingWay: IAutoMovieVector3 = rotateVector(
    inverse(from),
    AutoMovieGeometryVector3.subtract(linkPlace(frames, link), start),
  );
  const angleByCoordinate: ReadonlyMap<number, number> = new Map(
    turns.map(({ number }, index) => [number, angles[index]!] as const),
  );
  const freeSlideSet: ReadonlySet<number> = new Set(
    slides.map(({ number }) => number),
  );
  const ways: AutoMovieVector3Tuple[] = [];
  let before: IAutoMovieQuaternion = IDENTITY;
  for (let index: number = 0; index < motion.axes.length; ++index) {
    const axis: IAutoMovieRigAxis = motion.axes[index]!;
    const number: number = first + index;
    if (axis.motion === "turn") {
      const angle: number | undefined = followers.has(number)
        ? values?.[number]
        : angleByCoordinate.get(number);
      if (angle !== undefined)
        before = multiply(before, prepareAxisAngle(axis.direction)(angle));
    } else {
      const direction: IAutoMovieVector3 = rotateVector(before, axis.direction);
      if (followers.has(number)) {
        if (values !== null)
          remainingWay = AutoMovieGeometryVector3.addScaled(remainingWay, direction, -values[number]!);
      } else if (freeSlideSet.has(number)) {
        ways.push(tupleOf(direction));
      }
    }
  }
  const solved: readonly number[] | null = waysOf(ways, tupleOf(remainingWay));
  return [
    ...turns.map(({ number }, index) => [number, angles[index]!] as const),
    ...slides.map(({ number, axis }, index) =>
      [number, solved?.[index] ?? axis.rest] as const),
  ];
}

/** Lengths along up to three directions that sum to a way, or `null` for two along one line. */
function waysOf(
  directions: readonly AutoMovieVector3Tuple[],
  way: AutoMovieVector3Tuple,
): readonly number[] | null {
  const [a, b, c] = directions;
  if (!b) return [a![0] * way[0] + a![1] * way[1] + a![2] * way[2]];
  return solve3(
    a!,
    b,
    c ?? [a![1] * b[2] - a![2] * b[1], a![2] * b[0] - a![0] * b[2], a![0] * b[1] - a![1] * b[0]],
    way,
  );
}

function tupleOf({ x, y, z }: IAutoMovieVector3): AutoMovieVector3Tuple {
  return [x, y, z];
}

/** A turn as its axis times its angle, degrees, by the shorter way. */
function turnVectorOf({ x, y, z, w }: IAutoMovieQuaternion): IAutoMovieVector3 {
  const radians: Float64Array = new Float64Array(3);
  vectorOfTurn(x, y, z, w, radians, 0);
  return {
    x: radians[0]! * RAD2DEG,
    y: radians[1]! * RAD2DEG,
    z: radians[2]! * RAD2DEG,
  };
}
