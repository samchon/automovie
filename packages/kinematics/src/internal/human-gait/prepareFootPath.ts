import {
  AutoMovieGeometryMath as Math3,
  AutoMovieGeometryQuaternion as Q,
  AutoMovieGeometryRigidTransform as Rigid,
  AutoMovieGeometrySortedSearchOperations as Sorted,
  AutoMovieGeometryUnitStepOperations as Ease,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type { IAutoMovieQuaternion, IAutoMovieRigidTransform, IAutoMovieVector3 } from "@automovie/interface";

import { FOOT_BEARING } from "../human-support/FOOT_BEARING";
import type { IFootBearing } from "./IFootBearing";
import type { IFootPhase } from "./IFootPhase";
import type { IGaitMotion } from "./IGaitMotion";
import type { IStanceFoot } from "./IStanceFoot";
import type { IStanceSole } from "./IStanceSole";
import { LEG_MOTION } from "./LEG_MOTION";
import { TIME_UNIT } from "./TIME_UNIT";
import { pivotSole } from "./pivotSole";
import { placeLevel } from "./placeLevel";

const LEG_SECONDS: number = LEG_MOTION * TIME_UNIT;
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };

/** Bearings that follow each other at once, between two swings. */
interface IStance {
  start: number;
  end: number;

  /** The bearings by their index. */
  first: number;
  last: number;

  /** Degrees the sole tilts as it lands and as it leaves, the heel up. */
  landed: number;
  left: number;

  /** The whole sole is down between these seconds. */
  flat: number;
  rise: number;
}

/** A sole's level frame, its tilt, and the point of the sole it tilts about. */
interface ITilted {
  level: IAutoMovieRigidTransform;
  tilt: number;
  point: IAutoMovieVector3;
  toes: number;
}

/**
 * Prepare the path of one foot from its bearings.
 *
 * A foot that bears keeps its place. It leaves over its ball and lands on its
 * heel where the body passes over it, each at the angle that its leg has there,
 * so the ankle stays neutral; a foot that moves backward does the reverse. In the
 * air it keeps its place beside the root and goes from the one it has at the
 * start to the one it lands in, so it goes round with a body that turns, and
 * bows out by a foot's breadth where the other foot stands in its way. It moves
 * level only while it is clear of the floor.
 *
 * @param props.bearings Ordered by their start and never overlapping.
 * @param props.other The bearings of the other foot, which is `beyond`.
 * @param props.entry The sole's frame at `start`, where no bearing begins there.
 * @param props.end The last second. A foot that bears until then does not leave.
 */
export function prepareFootPath(props: {
  foot: IStanceFoot;
  bearings: readonly IFootBearing[];
  other: readonly IFootBearing[];
  beyond: IStanceFoot;
  entry: IAutoMovieRigidTransform;
  root: (second: number) => IGaitMotion;
  start: number;
  end: number;
}): {
  read: (second: number, left: boolean) => IStanceSole;
  phases: readonly IFootPhase[];
  keys: readonly number[];
} {
  const { foot, bearings, other, beyond, entry, root, start, end } = props;
  const toSole: (point: IAutoMovieVector3) => IAutoMovieVector3 = Rigid.prepareLocalPoint(foot.ankle);

  // A bearing that follows at once starts from where the last one ended.
  const origins: IAutoMovieRigidTransform[] = [];
  function follows(k: number): boolean {
    return k > 0 && bearings[k - 1]!.end === bearings[k]!.start;
  }
  function place(k: number, second: number): IAutoMovieRigidTransform {
    const { start: from, place: rest, slide } = bearings[k]!;
    return pivotSole(foot, bearings[k]!, root, second, slide > 0 && second < from + slide
      ? between(origins[k]!, rest, Ease.smootherstep((second - from) / slide)) : rest);
  }
  for (const [k, bearing] of bearings.entries())
    origins.push(follows(k) ? place(k - 1, bearing.start) : bearing.place);

  /** Degrees that the leg leans forward over the foot. */
  function lean(sole: IAutoMovieRigidTransform, second: number): number {
    const { position, heading }: IGaitMotion = root(second);
    const hip: IAutoMovieVector3 = V.subtract(
      Rigid.prepareLocalPoint(sole)(placeLevel(position, heading, foot.hip).position), foot.ankle.position);
    return Math.atan2(hip.z, hip.y) / Q.DEG2RAD;
  }

  const stances: IStance[] = [];
  for (const [k, bearing] of bearings.entries())
    if (follows(k)) Object.assign(stances.at(-1)!, { end: bearing.end, last: k });
    else stances.push({ start: bearing.start, end: bearing.end, first: k, last: k, landed: 0, left: 0, flat: 0, rise: 0 });
  for (const [k, stance] of stances.entries()) {
    const { first, last } = stance;
    const middle: number = (stance.start + stance.end) / 2;
    const lands: boolean = stance.start > start;
    const leaves: boolean = stance.end < end;
    // The sole is down once the other foot lets go, and rises again when that
    // foot has swung past.
    const next: number = Math.min(...other.map((bearing: Pick<IFootBearing, "end">): number =>
      bearing.end > stance.start ? bearing.end : Infinity));
    stance.flat = lands ? Math.min(stance.start + LEG_SECONDS, next, middle) : stance.start;
    const swing: number = (stances[k + 1]?.start ?? Infinity) - stance.end;
    const passes: number[] = other.slice(1).flatMap((bearing: Pick<IFootBearing, "start">, i: number): number[] => {
      const lifted: number = other[i]!.end;
      const passed: number = (lifted + bearing.start) / 2;
      return lifted < bearing.start && lifted >= stance.start && passed < stance.end ? [passed] : [];
    });
    stance.rise = leaves ? Math.max(stance.flat, bearings[last]!.opened,
      stance.end - (swing === Infinity ? LEG_SECONDS : swing), ...passes) : stance.end;
    // A shorter time tilts the foot as far as the leg's own pace allows.
    if (lands) stance.landed = lean(place(first, stance.start), stance.start)
      * Math.min(1, (stance.flat - stance.start) / LEG_SECONDS);
    if (leaves) stance.left = lean(place(last, stance.end), stance.end)
      * Math.min(1, (stance.end - stance.rise) / LEG_SECONDS);
  }

  function pivot(tilt: number): IAutoMovieVector3 {
    return tilt > 0 ? foot.ball : foot.heel;
  }
  function beside(sole: IAutoMovieRigidTransform, second: number): IAutoMovieRigidTransform {
    const { position, heading }: IGaitMotion = root(second);
    return Rigid.prepareRelative(placeLevel(position, heading, { x: 0, y: 0, z: 0 }))(sole);
  }
  function carried(relative: IAutoMovieRigidTransform, second: number, height: number): IAutoMovieRigidTransform {
    const { position, heading }: IGaitMotion = root(second);
    const sole: IAutoMovieRigidTransform = Rigid.prepareCompose(placeLevel(position, heading, { x: 0, y: 0, z: 0 }))(relative);
    return { ...sole, position: { ...sole.position, y: height } };
  }

  interface ISwing {
    start: number;
    end: number;
    lift: number;

    /** The stance before and after, where there is one. */
    before?: IStance;
    after?: IStance;

    /** The frames beside the root that it leaves and lands in, and the bow between them. */
    from: IAutoMovieRigidTransform;
    to: IAutoMovieRigidTransform;
    bow: IAutoMovieVector3;

    /** The height that it leaves and how much higher it lands. */
    floor: number;
    rise: number;
  }
  /** What a straight way past the bearing foot lacks to a foot's breadth, to the own side. */
  function bowOut(from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform, middle: number): IAutoMovieVector3 {
    const still: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
    const bearing: IFootBearing | undefined = other.find((one: IFootBearing): boolean =>
      one.start <= middle && middle < one.end);
    const way: IAutoMovieVector3 = { ...V.subtract(to.position, from.position), y: 0 };
    const length: number = V.length(way);
    if (!bearing || length === 0) return still;
    const apart: IAutoMovieVector3 = V.subtract(
      beside(pivotSole(beyond, bearing, root, middle), middle).position, from.position);
    const along: number = V.dot(apart, way) / length;
    // The bearing foot may lie beyond an end of the way.
    const aside: number = foot.breadth ** 2 - (along - Math3.clamp(along, 0, length)) ** 2;
    const side: number = Math.sign(way.z < 0 ? -foot.hip.x : foot.hip.x);
    const across: IAutoMovieVector3 = { x: side * way.z / length, y: 0, z: -side * way.x / length };
    const over: number = V.dot(apart, across);
    return over ** 2 < aside ? V.scale(across, Math.sqrt(aside) + over) : still;
  }
  const swings: ISwing[] = [];
  const seams: readonly (IStance | undefined)[] = [undefined, ...stances, undefined];
  for (const [k, after] of seams.slice(1).entries()) {
    const before: IStance | undefined = seams[k];
    const from: number = before?.end ?? start, to: number = after?.start ?? end;
    if (from >= to) continue;
    // A foot that is in the air at the start leaves from where it is.
    const left: IAutoMovieRigidTransform = before ? place(before.last, before.end) : entry;
    const landed: IAutoMovieRigidTransform = after ? place(after.first, after.start) : left;
    const relative: IAutoMovieRigidTransform = beside(left, from);
    swings.push({
      start: from, end: to, lift: bearings[(before ? before.last : after?.first) ?? -1]?.lift ?? 0,
      ...(before && { before }), ...(after && { after }), from: relative, floor: left.position.y,
      rise: landed.position.y - left.position.y,
      ...(after ? { to: beside(landed, to), bow: bowOut(relative, beside(landed, to), (from + to) / 2) }
        : { to: relative, bow: { x: 0, y: 0, z: 0 } }),
    });
  }

  function fly(swing: ISwing, second: number): ITilted {
    const { before, after, from, to, lift, bow, floor, rise } = swing;
    const span: number = swing.end - swing.start;
    const left: number = before?.left ?? 0, landed: number = after?.landed ?? 0;
    // The share of a half swing at which the foot is clear of the floor.
    const wait: number = lift > FOOT_BEARING ? 1 - Math.sqrt(1 - Math.sqrt(1 - Math.sqrt(1 - FOOT_BEARING / lift))) : 0;
    if (after) {
      const share: number = (second - swing.start) / span;
      const move: number = Ease.smoothstep(Math3.clamp((share - wait / 2) / (1 - wait), 0, 1));
      const roll: number = Ease.smootherstep(share);
      // It climbs before it goes forward and goes down after.
      const climb: number = Ease.smootherstep(Math3.clamp(rise > 0 ? 2 * share : 2 * share - 1, 0, 1));
      const time: number = swing.start + span * move;
      const { position, rotation }: IAutoMovieRigidTransform = between(from, to, move);
      const relative: IAutoMovieRigidTransform = { rotation, position: V.addScaled(position, bow, arch(4 * move * (1 - move))) };
      return {
        level: carried(relative, time, floor + rise * climb + lift * arch(4 * share * (1 - share))),
        tilt: left + (landed - left) * roll,
        point: V.prepareLerp(pivot(left), pivot(landed))(roll),
        toes: Math.max(0, left) * (1 - roll) + Math.max(0, landed) * roll,
      };
    }
    // A foot that does not land goes along with the root.
    if (!before) return { level: carried(from, second, floor), tilt: 0, point: foot.ball, toes: 0 };
    const away: number = Math.min(1, (second - swing.start) / LEG_SECONDS);
    const move: number = Ease.smootherstep(Math3.clamp((away - wait) / (1 - wait), 0, 1));
    const rest: number = left * (1 - Ease.smootherstep(away));
    return {
      level: carried(from, swing.start + (second - swing.start) * move, floor + lift * arch(away * (2 - away))),
      tilt: rest, point: pivot(left), toes: Math.max(0, rest),
    };
  }

  function stand(stance: IStance, second: number): ITilted {
    let k: number = stance.first;
    while (k < stance.last && bearings[k]!.end <= second) ++k;
    const settling: boolean = second < stance.flat;
    const tilt: number = settling
      ? stance.landed * (1 - Ease.smootherstep((second - stance.start) / (stance.flat - stance.start)))
      : second > stance.rise ? stance.left * Ease.smootherstep((second - stance.rise) / (stance.end - stance.rise)) : 0;
    return { level: place(k, second), tilt, toes: Math.max(0, tilt),
      point: pivot(settling ? stance.landed : stance.left) };
  }

  const starts: Float64Array = Float64Array.from(stances, (stance: IStance): number => stance.start);
  const airs: Float64Array = Float64Array.from(swings, (swing: ISwing): number => swing.start);
  /** The last interval that starts before an instant, or at it on its right. */
  function last(seconds: Float64Array, second: number, left: boolean): number {
    return Sorted.searchSorted(seconds, second, left ? "left" : "right") - 1;
  }
  function read(second: number, left: boolean): IStanceSole {
    const time: number = Math3.clamp(second, start, end);
    const limit: boolean = left && time > start;
    const stance: IStance | undefined = stances[last(starts, time, limit)] ?? (time === start ? stances[0] : undefined);
    const bears: boolean = stance !== undefined && time >= stance.start &&
      (time < stance.end || (time === stance.end && (limit || time === end)));
    const { level, tilt, point, toes }: ITilted = bears ? stand(stance!, time) : fly(swings[last(airs, time, limit)]!, time);
    const rotation: IAutoMovieQuaternion = Q.prepareAxisAngle(X)(tilt);
    const sole: IAutoMovieRigidTransform = Rigid.prepareCompose(level)({
      rotation, position: V.subtract(point, Q.rotateVector(rotation, point)) });
    return { ankle: Rigid.prepareCompose(sole)(foot.ankle), bears, toes,
      point: toSole(tilt === 0 ? { x: 0, y: 0, z: 0 } : point) };
  }

  const phases: IFootPhase[] = [];
  const keys: Set<number> = new Set(swings.flatMap((swing: ISwing): number[] =>
    [swing.start, (swing.start + swing.end) / 2, swing.end]));
  for (const stance of stances) for (let k: number = stance.first; k <= stance.last; ++k) {
    const bearing: IFootBearing = bearings[k]!;
    const cuts: number[] = [...new Set([bearing.start, bearing.start + bearing.slide, stance.flat, stance.rise, bearing.end])]
      .filter((second: number): boolean => second >= bearing.start && second <= bearing.end)
      .sort((a: number, b: number): number => a - b);
    for (const cut of cuts) keys.add(cut);
    if (cuts.length === 1) cuts.push(bearing.end);
    for (const [i, until] of cuts.slice(1).entries()) {
      const from: number = cuts[i]!;
      const tilt: number = until <= stance.flat ? stance.landed : from >= stance.rise ? stance.left : 0;
      const sliding: boolean = until <= bearing.start + bearing.slide && until > from;
      phases.push({ start: from, end: until, bearing: k,
        kind: sliding ? "bear" : bearing.free ? "pivot" : "plant",
        point: toSole(tilt !== 0 ? pivot(tilt) : bearing.free ? foot.ball : { x: 0, y: 0, z: 0 }) });
    }
  }
  return { read, phases, keys: [...keys] };
}

/** The share of a swing's height or bow over the parabola of its time, left and met at rest. */
function arch(parabola: number): number {
  return parabola ** 2 * (2 - parabola ** 2);
}

/** Go from one frame to another, level and by the shorter turn. */
function between(from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform, share: number): IAutoMovieRigidTransform {
  return { position: V.prepareLerp(from.position, to.position)(share), rotation: Q.prepareSlerp(from.rotation, to.rotation)(share) };
}
