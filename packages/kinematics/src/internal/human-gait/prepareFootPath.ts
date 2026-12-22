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
import { peakShare } from "./peakShare";
import { pivotSole } from "./pivotSole";
import { placeLevel } from "./placeLevel";
import { prepareEdgeSwing } from "./prepareEdgeSwing";
import { whenEased } from "./whenEased";

const LEG_SECONDS: number = LEG_MOTION * TIME_UNIT;
const X: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
const ORIGIN: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** How a swinging foot gives way to the foot that stands. */
interface IPass {
  /** What its way lies further out while it passes. */
  aside: IAutoMovieVector3;

  /** The shares of its time to go aside and to come back. */
  out: number;
  back: number;

  /** The share after which it advances, and the share that this takes. */
  wait: number;
  span: number;
}
const STRAIGHT: IPass = { aside: ORIGIN, out: 1, back: 1, wait: 0, span: 1 };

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
 * so the ankle stays neutral; a foot that moves backward does the reverse. A
 * bearing that states its pitch lands at that one, on the heel or the ball. In the
 * air it goes from its place beside the body at the start to the one it lands in,
 * so it goes round with a body that turns. Where the other foot stands in its way,
 * it moves aside by a foot's breadth before both overlap and back after. It moves
 * level only while it is clear of the floor. Where it crosses edges, it rises by
 * them and not by its lift.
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
    const { flat, pitch }: IFootBearing = bearings[first]!;
    if (flat) stance.flat = stance.start;
    else if (lands && pitch !== undefined) stance.landed = pitch === 0 ? 0 : -pitch;
    else if (lands) stance.landed = lean(place(first, stance.start), stance.start)
      * Math.min(1, (stance.flat - stance.start) / LEG_SECONDS);
    if (bearings[last]!.flat === true) stance.rise = stance.end;
    else if (leaves) stance.left = lean(place(last, stance.end), stance.end)
      * Math.min(1, (stance.end - stance.rise) / LEG_SECONDS);
  }

  function pivot(tilt: number): IAutoMovieVector3 {
    return tilt > 0 ? foot.ball : foot.heel;
  }
  function beside(sole: IAutoMovieRigidTransform, second: number): IAutoMovieRigidTransform {
    const { position, heading }: IGaitMotion = root(second);
    return Rigid.prepareRelative(placeLevel(position, heading, ORIGIN))(sole);
  }
  function carried(relative: IAutoMovieRigidTransform, second: number): IAutoMovieRigidTransform {
    const { position, heading }: IGaitMotion = root(second);
    return Rigid.prepareCompose(placeLevel(position, heading, ORIGIN))(relative);
  }

  interface ISwing {
    start: number;
    end: number;
    lift: number;

    /** The share of its time at which its lift is highest. */
    peak: number;

    /** The stance before and after, where there is one. */
    before?: IStance;
    after?: IStance;

    /** The sole at a share of its way, and how it gives way to the other foot. */
    way: (share: number) => IAutoMovieRigidTransform;
    pass: IPass;

    /** The height that it leaves and how much higher it lands. */
    floor: number;
    rise: number;

    /** Its way over the edges that it crosses, in place of the lift. */
    over?: ReturnType<typeof prepareEdgeSwing>;
  }
  /** Give way where the straight way leads less than a foot's breadth past the bearing foot. */
  function passBy(way: ISwing["way"], from: number, to: number): IPass {
    const middle: number = (from + to) / 2;
    const bearing: IFootBearing | undefined = other.find((one: IFootBearing): boolean =>
      one.start <= middle && middle < one.end);
    const chord: IAutoMovieVector3 = { ...V.subtract(way(1).position, way(0).position), y: 0 };
    const length: number = V.length(chord);
    if (!bearing || length === 0) return STRAIGHT;
    const stands: IAutoMovieVector3 = pivotSole(beyond, bearing, root, middle).position;
    const before: number = V.dot(V.subtract(stands, way(0).position), chord) / length;
    const after: number = V.dot(V.subtract(way(1).position, stands), chord) / length;
    if (before <= 0 || after <= 0) return STRAIGHT;
    // The foot gives way to its own side of the body.
    const { heading }: IGaitMotion = root(middle);
    const { x, z }: IAutoMovieVector3 = placeLevel(ORIGIN, -heading, chord).position;
    const side: number = Math.sign(z < 0 ? -foot.hip.x : foot.hip.x) / length;
    const across: IAutoMovieVector3 = placeLevel(ORIGIN, heading, { x: side * z, y: 0, z: -side * x }).position;
    const over: number = V.dot(V.subtract(stands, way(0.5).position), across);
    if (over ** 2 >= foot.breadth ** 2) return STRAIGHT;
    const aside: number = foot.breadth + over;
    // It is aside while the feet overlap in length. Where the way leaves too
    // little time for that, it waits, so that it moves aside as fast as it advances.
    const overlap: number = foot.toe.z - foot.heel.z;
    const free: number = whenEased(Math.max(0, before - overlap) / length);
    const freed: number = whenEased(Math.max(0, after - overlap) / length);
    const even: number = aside / (2 * aside + length);
    const out: number = Math.max(free, even), back: number = Math.max(freed, even);
    const span: number = (1 - out - back) / (1 - free - freed);
    return { aside: V.scale(across, aside), out, back, wait: out - free * span, span };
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
    function goAlong(share: number): IAutoMovieRigidTransform {
      return carried(relative, from + (to - from) * share);
    }
    // It goes round with the body that turns, and straight with one that does not.
    const lands: IAutoMovieRigidTransform = beside(landed, to);
    const path: (share: number) => IAutoMovieVector3 = V.prepareLerp(root(from).position, root(to).position);
    function goTo(share: number): IAutoMovieRigidTransform {
      return Rigid.prepareCompose(placeLevel(path(share), root(from + (to - from) * share).heading, ORIGIN))(
        between(relative, lands, share));
    }
    const edges: readonly IAutoMovieVector3[] | undefined = after && bearings[after.first]!.over;
    const apex: number | undefined = before && bearings[before.last]!.apex;
    swings.push({
      over: edges && prepareEdgeSwing({ foot, from: left, to: landed, edges }), start: from, end: to, lift: bearings[(before ? before.last : after?.first) ?? -1]?.lift ?? 0,
      peak: apex === undefined ? 0.5 : (apex - from) / (to - from),
      ...(before && { before }), ...(after && { after }), floor: left.position.y, rise: landed.position.y - left.position.y,
      ...(after ? { way: goTo, pass: passBy(goTo, from, to) } : { way: goAlong, pass: STRAIGHT }),
    });
  }

  function fly(swing: ISwing, second: number): ITilted {
    const { before, after, way, lift, peak, pass, floor, rise, over } = swing;
    function level(share: number, height: number, aside: number = 0): IAutoMovieRigidTransform {
      const { position, rotation }: IAutoMovieRigidTransform = way(share);
      return { rotation, position: { ...V.addScaled(position, pass.aside, aside), y: height } };
    }
    const span: number = swing.end - swing.start;
    const left: number = before?.left ?? 0, landed: number = after?.landed ?? 0;
    // The share of a half swing at which the foot is clear of the floor.
    const wait: number = lift > FOOT_BEARING ? 1 - Math.sqrt(1 - Math.sqrt(1 - Math.sqrt(1 - FOOT_BEARING / lift))) : 0;
    if (after) {
      const share: number = (second - swing.start) / span;
      // The sole is level while it changes the point that it tilts about, so
      // no part of it dips under that level.
      const tilt: number = share < 0.5 ? left * (1 - Ease.smootherstep(2 * share)) : landed * Ease.smootherstep(2 * share - 1);
      const tilted: Pick<ITilted, "tilt" | "point" | "toes"> = { tilt, point: pivot(share < 0.5 ? left : landed), toes: Math.max(0, tilt) };
      function goAside(clear: number): number {
        return Ease.smootherstep(Math.min(1, clear / pass.out)) * Ease.smootherstep(Math.min(1, (1 - clear) / pass.back));
      }
      if (over) {
        const { move, height, opened, closed }: ReturnType<typeof over.read> = over.read(share);
        return { ...tilted, level: level(move, height, goAside(
          pass.wait * opened + pass.span * whenEased(move) + (1 - pass.wait - pass.span) * closed)) };
      }
      const risen: number = peakShare(share, peak);
      const lifted: number = peakShare(wait / 2, 1 - peak), lowered: number = peakShare(1 - wait / 2, 1 - peak);
      const clear: number = Math3.clamp((share - lifted) / (lowered - lifted), 0, 1);
      const move: number = Ease.smoothstep(Math3.clamp((clear - pass.wait) / pass.span, 0, 1));
      // It climbs before it goes forward and goes down after.
      const climb: number = Ease.smootherstep(Math3.clamp(rise > 0 ? 2 * risen : 2 * risen - 1, 0, 1));
      return { ...tilted, level: level(move, floor + rise * climb + lift * arch(4 * risen * (1 - risen)), goAside(clear)) };
    }
    // A foot that does not land goes along with the root.
    if (!before) return { level: level((second - swing.start) / span, floor), tilt: 0, point: foot.ball, toes: 0 };
    const away: number = Math.min(1, (second - swing.start) / LEG_SECONDS);
    const move: number = Ease.smootherstep(Math3.clamp((away - wait) / (1 - wait), 0, 1));
    const rest: number = left * (1 - Ease.smootherstep(away));
    return {
      level: level((second - swing.start) / span * move, floor + lift * arch(away * (2 - away))),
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

  function slides(stance: IStance, second: number, limit: boolean): boolean {
    return bearings.slice(stance.first, stance.last + 1).some(({ start: from, slide }: IFootBearing): boolean =>
      slide > 0 && (limit ? from < second && second <= from + slide : from <= second && second < from + slide));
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
    return { ankle: Rigid.prepareCompose(sole)(foot.ankle), bears, slides: bears && slides(stance!, time, limit), toes,
      point: toSole(tilt === 0 ? { x: 0, y: 0, z: 0 } : point) };
  }

  const phases: IFootPhase[] = [];
  const keys: Set<number> = new Set(swings.flatMap((swing: ISwing): number[] =>
    [0, ...swing.over?.keys ?? [0.5, swing.peak], 1].map((share: number): number => share === 1 ? swing.end : swing.start + (swing.end - swing.start) * share)));
  for (const stance of stances) for (let k: number = stance.first; k <= stance.last; ++k) {
    const bearing: IFootBearing = bearings[k]!;
    // An entered foot that slides at once bears where it stood for no time.
    if (bearing.start === bearing.end && k < stance.last) continue;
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
        point: toSole(tilt !== 0 ? pivot(tilt) : bearing.free ? foot[bearing.about ?? "ball"] : { x: 0, y: 0, z: 0 }) });
    }
  }
  return { read, phases, keys: [...keys] };
}

/** The share of a swing's height over the parabola of its time, left and met at rest. */
function arch(parabola: number): number {
  return parabola ** 2 * (2 - parabola ** 2);
}

/** Go from one frame to another, level and by the shorter turn. */
function between(from: IAutoMovieRigidTransform, to: IAutoMovieRigidTransform, share: number): IAutoMovieRigidTransform {
  return { position: V.prepareLerp(from.position, to.position)(share), rotation: Q.prepareSlerp(from.rotation, to.rotation)(share) };
}
