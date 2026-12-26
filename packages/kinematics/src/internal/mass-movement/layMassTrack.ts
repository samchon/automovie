import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryMath,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWant } from "./IMassWant";
import type { IMassWorld } from "./IMassWorld";
import { limitMonotoneTangents } from "../motion-path/timing/limitMonotoneTangents";
import { clampMassPlace } from "./clampMassPlace";
import { easeMassKeys } from "./easeMassKeys";
import { joinMass } from "./joinMass";
import { listCurveKnots } from "./listCurveKnots";
import { nearestOf } from "./nearestOf";
import { outlineMassRegion } from "./outlineMassRegion";
import { pullMassPlace } from "./pullMassPlace";
import { raiseMassPlace } from "./raiseMassPlace";
import { reachedHeights } from "./reachedHeights";
import { readInnerRate } from "./readInnerRate";
import { readMassBase } from "./readMassBase";
import { solveMassRate } from "./solveMassRate";
import { sortSeconds } from "./sortSeconds";
import { stepMassDrive } from "./stepMassDrive";

const NONE: Vector = { x: 0, y: 0, z: 0 };
const [X, Y, Z]: readonly [Vector, Vector, Vector] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Part of a direction below which it asks nothing of the level way, or of the height. */
const ASIDE: number = 1e-6;

/** Deepest place of a cubic that leaves a key with a rate and comes back to it, by rate and time. */
const DIP: number = 4 / 27;

/** Least part of the weight that contacts bear while the mass comes to rest. Friction holds nothing without it. */
const BORNE: number = 1 / 3;

/** Least part of its time in which a landing is taken up. It loads the contacts with 9 weights. */
const HARD: number = (1 - BORNE) / 4;

/** Seconds, as a part of a stretch, over which the change of a rate is read. */
const BESIDE: number = AutoMovieGeometryMath.pow(2, -12);

/** Parts of a whole swing between two knots. The cubic between them errs by a thousandth of it. */
const SWING: number = 8;

/**
 * Lay the level way of a common mass, or its height, through keys.
 *
 * A key stands at each change of what bears the mass, at each wish and at both ends. Between a key
 * and the next place that is wanted the mass goes on evenly beside what carries it, and each key
 * is brought to where its contacts bear the mass. The keys are joined by cubics that do not run
 * beyond them.
 *
 * A movement that repeats begins where its first and its last contacts bear it, and passes from one
 * pass to the next with one speed. It goes evenly between the places that are wanted, so equal steps
 * get equal keys.
 *
 * Where forces alone decide the movement, as in the air, on a slide or on a swing, it follows from
 * them, and its first speed is the one that gets to the key behind it. A run from the begin of the
 * group has the speed of that, and arrives where it does.
 *
 * Over even ground the mass balances on a way of its own. There a key stands on that way, and only
 * what is wanted, a given speed and a push lead it aside.
 *
 * @param level The level way for the height, or `null` where the level way itself is asked for.
 * @param leans The ways on which the mass balances, by stretch.
 * @param burdens What other groups lay on this one, for a place of its centre.
 * @param leads What contacts without a joint to the root settle, by stretch.
 */
export function layMassTrack(
  course: IMassCourse,
  world: IMassWorld,
  carry: (stretch: number, second: number, side: AutoMovieCompilerSide) => IMassPoint,
  level: IMassTrack | null,
  leans: readonly (IMassLean | null)[],
  burdens: (second: number, side: AutoMovieCompilerSide, centre: Vector) => readonly IMassBurden[],
  leads: readonly (readonly IMassLed[])[],
): IMassTrack {
  const { stretches, start, wants, base, repeats } = course;
  const { frame, fall, near, close } = world;
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const seconds: readonly number[] = sortSeconds(
    [
      from,
      ...stretches.map((one) => one.end),
      ...wants.map(({ second }) => second),
      ...(base ? listCurveKnots(base) : []),
    ].filter((second) => second >= from && second <= to),
    near,
  );
  const count: number = seconds.length - 1;
  const inside: readonly number[] = seconds.slice(0, -1).map((second, index) =>
    findStretch((second + seconds[index + 1]!) / 2),
  );
  const lawOf = (key: number): IMassStretch["law"] | undefined => stretches[inside[key]!]?.law;
  const isDriven = (key: number): boolean => {
    const law: IMassStretch["law"] | undefined = lawOf(key);
    return !base && law !== undefined && (level ? law === "free" : law !== "borne");
  };
  const wanted: readonly (readonly IMassWant[])[] = seconds.map((second) =>
    wants.filter((one) =>
      Math.abs(one.second - second) <= near &&
      one.along.some(({ direction }) => V.length(only(direction)) > ASIDE),
    ),
  );
  const isAnchor = (key: number): boolean => (key === count && (course.end ?? repeats) !== null) || (wanted[key]!.length > 0 && !(isDriven(key - 1) && isDriven(key)));
  /** The stretch that begins at a key, with all that sets in there. */
  const entered: readonly (IMassStretch | null)[] = seconds.map((_, key) =>
    (key < count && inside[key] !== inside[key - 1]
      ? stretches[inside[key]!]!
      : null),
  );
  const kicks: readonly Vector[] = entered.map((one) =>
    (one
      ? only(
          V.scale(
            one.pushes.reduce(
              (sum, { impulse }) => V.add(sum, frame.enter(impulse)),
              NONE,
            ),
            1 / one.source.mass,
          ),
        )
      : NONE),
  );

  // Each key has a place and a rate before what joins and pushes there, and one behind it.
  const comes: Vector[] = [only(start.place)];
  const goes: Vector[] = [];
  const arrives: (Vector | null)[] = [repeats ? null : only(start.rate)];
  const leaves: (Vector | null)[] = [];
  const drives: IDrive[] = [];
  /** Whether the reach of the chains leaves the height at a key as it comes. */
  const unbound: boolean[] = [];
  let end: IMassPoint | null = course.end;
  if (repeats) {
    comes[0] = beginPass(repeats);
    const { y }: Vector = level ? comes[0] : start.place;
    const first: Vector = level ? { ...start.place, y } : { ...comes[0], y };
    end = { place: V.add(repeats.turn(first), repeats.shift), rate: NONE };
  }
  const caps: readonly number[] = level && !base ? listCaps() : [];
  let origin: number = 0;
  enter(0);
  for (let key: number = 0; key < count;) {
    if (!isDriven(key)) {
      const next: number = key + 1;
      const aimed: Vector = aim(key, next);
      const low: Vector = lower(key, next, aimed);
      comes[next] = next === count && end ? only(end.place) : keepLed(next, aimed, settle(next, low));
      unbound[next] = level !== null && !base && aimed.y <= caps[next]! && V.distance(comes[next]!, low) <= close;
      arrives[next] = next === count && end && !repeats ? only(end.rate) : null;
      enter(next);
      if (isAnchor(next) || entered[next]?.joins.length) origin = next;
      key = next;
      continue;
    }
    let last: number = key;
    while (last < count && isDriven(last)) ++last;
    const run: readonly IDrive[] = findRun(key, last);
    leaves[key] = run[0]!.goes.rate;
    arrives[key] = V.subtract(leaves[key]!, kicks[key]!);
    for (const one of run.slice(1)) {
      comes[one.key] = one.comes.place;
      arrives[one.key] = one.comes.rate;
      goes[one.key] = one.goes.place;
      leaves[one.key] = one.goes.rate;
    }
    for (const one of run) drives[one.key] = one;
    enter(last);
    origin = last;
    key = last;
  }
  if (repeats) tiePasses(repeats);

  const pieces: IPiece[] = [];
  let first: number = 0;
  for (const [index] of inside.entries()) {
    const next: number = index + 1;
    if (isDriven(index)) {
      const { states } = drives[index]!;
      for (const [number, state] of states.entries())
        pieces.push({
          from: state.second,
          to: (states[number + 1]?.second ?? seconds[next])!,
          read: (second) => step(index, state, second),
        });
      first = next;
    } else if (next === count || isDriven(next) || breaks(next)) {
      pieces.push(...joinKeys(first, next));
      first = next;
    }
  }
  return {
    seconds: [...pieces.map((piece) => piece.from), to],
    read: (second, side) => {
      let [low, high]: [number, number] = [0, pieces.length];
      while (high - low > 1) {
        const middle: number = (low + high) >> 1;
        const begun: number = pieces[middle]!.from;
        if (side === "left" ? begun < second : begun <= second) low = middle;
        else high = middle;
      }
      const piece: IPiece = pieces[low]!;
      return piece.read(
        Math.min(Math.max(second, piece.from), piece.to),
        side,
      );
    },
  };

  function only({ x, y, z }: Vector): Vector {
    return level ? { x: 0, y, z: 0 } : { x, y: 0, z };
  }

  /** Whether the speed jumps at a key between two others, by a push or by what carries the mass. */
  function breaks(key: number): boolean {
    return V.length(kicks[key]!) > 0 || V.distance(
      carriedAt(key - 1, seconds[key]!, "left").rate,
      carriedAt(key, seconds[key]!, "right").rate,
    ) > close;
  }

  function findStretch(second: number): number {
    let low: number = 0;
    let high: number = stretches.length - 1;
    while (low < high) {
      const middle: number = (low + high) >> 1;
      if (second < stretches[middle]!.end) high = middle;
      else low = middle + 1;
    }
    return low;
  }

  function carriedAt(
    key: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): IMassPoint {
    const { place, rate }: IMassPoint = carry(inside[key]!, second, side);
    return { place: only(place), rate: only(rate) };
  }

  /** Where what carries the mass is at a key, as seen before it. */
  function carriedBefore(key: number): Vector {
    return carriedAt(Math.max(0, key - 1), seconds[key]!, "left").place;
  }

  /** Complete a level place by its height, or a height by its level place. */
  function complete(key: number, place: Vector): Vector {
    if (level) {
      const { place: { x, z } }: IMassPoint = level.read(seconds[key]!, "left");
      return { x, y: place.y, z };
    }
    return { ...place, y: guessHeight(seconds[key]!) };
  }

  /** The height comes later, so the level way takes it as going evenly from the begin to the end. */
  function guessHeight(second: number): number {
    const share: number = (second - from) / (to - from);
    return start.place.y + share * ((end ?? start).place.y - start.place.y);
  }

  function pull(key: number, place: Vector): Vector {
    const own: readonly IMassWant[] = wanted[key]!;
    if (!own.length) return place;
    if (level) return only(raiseMassPlace(complete(key, place), own));
    // A lean already follows the level part of a slanted wish. Project from the
    // preceding anchor along that part, so the height still to be raised does not move it twice.
    const first: Vector | undefined = leadAt(key) ? goes[origin] : undefined;
    const before: Vector = own.flatMap(({ along }) => along).reduce((from: Vector, { direction }) => {
      const part: Vector = only(direction);
      const square: number = V.dot(part, part);
      return first && Math.abs(direction.y) > ASIDE && square > ASIDE * ASIDE
        ? V.addScaled(from, part, V.dot(V.subtract(first, from), part) / square)
        : from;
    }, place);
    return only(pullMassPlace(complete(key, before), own));
  }

  /**
   * Bring the place before a key to what is wanted there, and then to where it is borne. A mass that
   * comes on the way on which it balances is as near to it already as its supports bear.
   */
  function settle(key: number, place: Vector): Vector {
    const wished: boolean = wanted[key]!.length > 0;
    const pulled: Vector = pull(key, place);
    const way: Vector | null = leadAt(key);
    if (!way) return bound(key, pulled, wished || base !== null);
    // Only the way beside a base and that of a repeated pass are laid without what is wanted.
    if (!base && !repeats && !isDriven(key - 1)) return place;
    if (!wished) return pulled;
    // On its way the mass may be beside its supports, so it is never held farther off than there.
    const borne: Vector = bound(key, pulled, true);
    return V.distance(way, pulled) < V.distance(borne, pulled) ? way : borne;
  }

  /**
   * Leave a key that nobody wants anywhere where the contacts without a joint to the root have brought it. No
   * other contact and no reach takes the root off them.
   */
  function keepLed(key: number, aimed: Vector, settled: Vector): Vector {
    if (wanted[key]!.length > 0) return settled;
    return leads[inside[key - 1]!]!.reduce((place, one) => {
      if (level) return one.upright ? aimed : place;
      return one.level.reduce((at, direction) => V.addScaled(at, direction, V.dot(direction, V.subtract(aimed, at))), place);
    }, settled);
  }

  /**
   * Bring a height that nobody states so low that what bears the mass never has to pull it down.
   *
   * One cubic goes the way `D` over the time `T` between the rates `r` and `s`. At its ends it asks
   * for no more than a part `g` of the fall, which leaves the rest of the weight on the contacts, where `(4 r + 2 s) T - g T² <= 6 D <= (2 r + 4 s) T + g T²`. So a
   * mass that comes down goes on down until it can rest, and one that has to be low soon is low
   * in time.
   */
  function lower(key: number, next: number, place: Vector): Vector {
    if (!level || base || isAnchor(next)) return place;
    const [begun, ended]: readonly [IMassPoint, Vector] = [carriedAt(key, seconds[key]!, "right"), carriedAt(key, seconds[next]!, "left").place];
    const rate: number = leaves[key] ? leaves[key]!.y - begun.rate.y : 0;
    const rests: number = rate < 0
      ? goes[key]!.y + ended.y - begun.place.y + (rate * (seconds[next]! - seconds[key]!)) / 3 + fallOver(key)
      : Infinity;
    return { ...place, y: Math.min(place.y, rests, caps[next]!) };
  }

  /** The greatest height at each key from which the mass still gets under all that its reach allows later. */
  function listCaps(): readonly number[] {
    const found: number[] = seconds.map(() => Infinity);
    for (let key: number = count; key > 0; --key) {
      if (!isDriven(key - 1)) found[key] = Math.min(found[key]!, reachAt(key - 1, key, "left"));
      if (key === count || isDriven(key)) continue;
      const shift: number = carriedAt(key, seconds[key + 1]!, "left").place.y - carriedAt(key, seconds[key]!, "right").place.y;
      // A mass that joins there moves the common centre, so what bounds it later says nothing before.
      const later: number = entered[key + 1]?.joins.length ? Infinity : found[key + 1]!;
      const joined: boolean = Boolean(entered[key]?.joins.length);
      if (!joined) found[key] = Math.min(found[key]!, reachAt(key, key, "right"), later - shift + fallOver(key));
    }
    return found;
  }

  /** The greatest height that the chains between a key and the next one allow at one of both. */
  function reachAt(key: number, at: number, side: AutoMovieCompilerSide): number {
    return heightsAt(inside[key]!, seconds[at]!, side, level!.read(seconds[at]!, side).place)?.[1] ?? Infinity;
  }

  /** How far the mass gets down between a key and the next one, from rest to rest, by what it leaves of its weight and what pulls it. */
  function fallOver(key: number): number {
    const { holders, source: { contacts, mass } } = stretches[inside[key]!]!;
    const pull: number = contacts.reduce(
      (sum, { at }) => sum + (at.normal === null ? Infinity : at.pull ?? 0),
      holders.length > 0 ? Infinity : 0,
    );
    const time: number = seconds[key + 1]! - seconds[key]!;
    return (time * time * (fall * (1 - BORNE) + pull / mass)) / 6;
  }

  /** The way on which the mass balances in the time behind a key. */
  function leanOf(key: number): IMassLean | null {
    return level || key < 0 || key >= count ? null : leans[inside[key]!]!;
  }

  /** Where the mass balances at a key, as seen before it if it does so there, or `null`. */
  function leadAt(key: number): Vector | null {
    const [before, after]: readonly (IMassLean | null)[] = [leanOf(key - 1), leanOf(key)];
    return before
      ? before.read(seconds[key]!, "left").place
      : after && after.read(seconds[key]!, "right").place;
  }

  /**
   * Where the mass is at a key on the way on which it balances.
   *
   * That way comes as near to what is wanted as the supports bear, so no wish leads the mass beside it.
   * Where a landing or a contact at the root has left it there, a load that goes as far aside bears it on,
   * and only the borders of the supports bring it back. A stated end takes it to its place, evenly in time, and so does a contact
   * without a joint to the root that sets in.
   */
  function aimLeant(way: Vector, last: number, key: number): Vector {
    const before: IMassLean | null = leanOf(last);
    if (before?.run !== (leanOf(key - 1) ?? leanOf(key))!.run) return way;
    const aside: Vector = V.subtract(goes[last]!, before.read(seconds[last]!, "right").place);
    let stop: number = key;
    while (stop < count && (inside[stop] === inside[stop - 1] || leads[inside[stop]!]!.length === 0)) ++stop;
    const there: Vector | undefined = stop < count ? leanOf(stop)?.read(seconds[stop]!, "right").place : end ? only(end.place) : undefined;
    if (there && leanOf(stop - 1)?.run === before.run) {
      const share: number = (seconds[key]! - seconds[last]!) / (seconds[stop]! - seconds[last]!);
      return V.add(way, V.addScaled(V.scale(aside, 1 - share), V.subtract(there, leadAt(stop)!), share));
    }
    if (V.length(aside) <= close) return way;
    const led: Vector = V.add(way, aside);
    const borne: Vector = bound(key, led, true, false);
    return V.distance(way, led) < V.distance(borne, led) ? way : borne;
  }

  /**
   * Bring a place at a key to where the contacts bear it.
   *
   * @param isEither Whether those on one side of the key may do so alone.
   */
  function bound(key: number, place: Vector, wished: boolean, isEither: boolean = wished && !base): Vector {
    const joined: IMassStretch | null = key > 0 && entered[key]?.joins.length ? entered[key]! : null;
    const [shift, unit]: readonly Vector[] = joined
      ? [NONE, { x: 1, y: 1, z: 1 }].map((one) => joinMass(joined, { place: one, rate: NONE }, frame).place)
      : [NONE, { x: 1, y: 1, z: 1 }];
    // What bounds the mass behind the key is turned to the mass before it.
    const kept: number = unit!.x - shift!.x;
    const sides: readonly (readonly [key: number, side: AutoMovieCompilerSide])[] =
      [[key - 1, "left"], [key, "right"]];
    if (level) {
      let [least, most]: [number, number] = [-Infinity, Infinity];
      const before: Vector = complete(key, place);
      for (const [own, side] of sides) {
        const behind: boolean = side === "right" && kept > 0;
        const heights = own < 0 || own >= count || isDriven(own)
          ? null
          : heightsAt(inside[own]!, seconds[key]!, side, behind && joined
              ? joinMass(joined, { place: before, rate: NONE }, frame).place
              : before);
        if (!heights) continue;
        const [low, high]: readonly number[] = behind
          ? heights.map((height) => (height - shift!.y) / kept)
          : heights;
        // Of bounds that leave nothing between them the mean is taken.
        [least, most] = [Math.max(least, low!), Math.min(most, high!)];
      }
      const y: number = least > most
        ? (least + most) / 2
        : Math.min(Math.max(place.y, least), most);
      return { x: 0, y, z: 0 };
    }
    const regions = sides.flatMap(([own, side]) => {
      const found = regionsAt(own, seconds[key]!, side, complete(key, place), wished);
      if (!found) return [];
      if (side === "left" || !(kept > 0) || !joined) return [found];
      const turn = (region: NonNullable<typeof found>["whole"]): typeof region => ({
        corners: region.corners.map(({ x, z }) => ({ x: (x - shift!.x) / kept, z: (z - shift!.z) / kept })),
        sides: region.sides.map(({ x, z, most }) => ({ x, z, most: (most - x * shift!.x - z * shift!.z) / kept })),
      });
      return [{ whole: turn(found.whole), habit: found.habit && turn(found.habit) }];
    });
    const clamp = (own: typeof regions): Vector => {
      const { x, z } = clampMassPlace(place, own, wished ? "wished" : "kept", close);
      return { x, y: 0, z };
    };
    // A place that is wanted where contacts come or go has to be borne by those on one side only.
    return isEither && regions.length > 1 ? nearestOf(place, regions.map((one) => clamp([one]))) : clamp(regions);
  }

  /** The heights that the chains of a stretch allow over a level place, or `null` for all. */
  function heightsAt(
    stretch: number,
    second: number,
    side: AutoMovieCompilerSide,
    place: Vector,
  ): readonly [number, number] | null {
    return reachedHeights(stretches[stretch]!.source.reaches, second, side, place, frame);
  }

  /** What bears the mass at a second within the time behind a key, or nothing. */
  function regionsAt(
    key: number,
    second: number,
    side: AutoMovieCompilerSide,
    centre: Vector,
    wished: boolean,
  ) {
    if (key < 0 || key >= count) return null;
    const stretch: IMassStretch = stretches[inside[key]!]!;
    const { law, holders, source: { contacts } } = stretch;
    // One that another holds may be wanted outside its own contacts, because the hold gives the rest.
    if (law !== "borne" || !contacts.length || (wished && holders.length && !base)) return null;
    let change: Vector;
    if (base && !leanOf(key)) {
      change = only(readMassBase(base, frame, second, side).change);
    } else if (!leanOf(key) && stretch.law === "borne" && contacts.every(({ moves }) => !moves)) {
      change = NONE;
    } else {
      const beside: number = BESIDE * (stretch.end - stretch.begin) * (side === "left" ? -1 : 1);
      change = V.scale(
        V.subtract(
          carriedAt(key, second + beside, side).rate,
          carriedAt(key, second, side).rate,
        ),
        1 / beside,
      );
    }
    const outline = (habit: boolean) => outlineMassRegion(
      stretch,
      second,
      side,
      centre,
      change,
      frame.enter(readInnerRate(stretch.source.inner, second, side)),
      burdens(second, side, centre),
      habit,
      world,
    );
    const whole = outline(false);
    return whole && {
      whole,
      habit: !wished && contacts.some(({ at: { habit } }) => habit) ? outline(true) : null,
    };
  }

  /**
   * Where the mass is at a key as it goes evenly between the places that are wanted, or, where none
   * comes, as it was at the key before.
   */
  function aim(last: number, key: number): Vector {
    if (base) return carriedBefore(key);
    const way: Vector | null = leadAt(key);
    if (way) return aimLeant(way, last, key);
    let anchor: number = key;
    while (anchor <= count && !isAnchor(anchor)) ++anchor;
    const before: number = anchor > count || anchor === key ? last : origin;
    const carried: Vector = carriedAt(before, seconds[before]!, "right").place;
    const own: Vector = V.subtract(goes[before]!, carried);
    const shifted: Vector = V.add(own, carriedBefore(key));
    if (anchor > count || anchor === key) return shifted;
    let [place, beside]: [Vector, Vector] = [V.add(own, carriedBefore(anchor)), carriedBefore(anchor)];
    place = anchor === count && end ? only(end.place) : pull(anchor, place);
    // What joins on the way moves the common centre, so its place is followed back.
    for (let one: number = anchor - 1; one > before; --one) {
      const joined: IMassStretch | null = entered[one]!;
      if (!joined?.joins.length) continue;
      const here: Vector = carriedBefore(one);
      place = V.add(V.subtract(place, beside), here);
      const zero: Vector = only(joinMass(joined, { place: NONE, rate: NONE }, frame).place);
      const kept: number = 1 - joined.joins.reduce((sum, { mass }) => sum + mass, 0) / joined.source.mass;
      if (kept > 0) place = V.scale(V.subtract(place, zero), 1 / kept);
      beside = here;
    }
    const share: number = (seconds[key]! - seconds[before]!) / (seconds[anchor]! - seconds[before]!);
    return V.addScaled(shifted, V.subtract(V.subtract(place, beside), own), share);
  }

  /** Go over a key, with what joins and pushes there. */
  function enter(key: number): void {
    const stretch: IMassStretch | null = entered[key]!;
    const rate: Vector | null = arrives[key]!;
    const jump = (side: AutoMovieCompilerSide): Vector => only(readMassBase(base!, frame, seconds[key]!, side).place);
    goes[key] = base && key < count
      ? V.add(V.subtract(comes[key]!, jump("left")), jump("right"))
      : stretch?.joins.length
        ? only(joinMass(stretch, { place: comes[key]!, rate: NONE }, frame).place)
        : comes[key]!;
    leaves[key] = rate && V.add(rate, kicks[key]!);
  }

  /** The movement by known forces from one key to another, behind the first one. */
  function driveFrom(
    key: number,
    last: number,
    rate: Vector,
    pushed: boolean = true,
  ): readonly IDrive[] {
    let point: IMassPoint = { place: goes[key]!, rate };
    const run: IDrive[] = [];
    let before: IMassPoint = point;
    for (let own: number = key; own <= last; ++own) {
      if (own > key) {
        before = point;
        const stretch: IMassStretch | null = own < last ? entered[own]! : null;
        const joined: IMassPoint = stretch
          ? joinMass(stretch, point, frame)
          : point;
        point = {
          place: only(joined.place),
          rate: V.add(only(joined.rate), pushed && own < last ? kicks[own]! : NONE),
        };
      }
      const states: (IMassPoint & { readonly second: number })[] = [];
      const begun: IMassPoint = point;
      if (own < last)
        for (const second of listKnots(own)) {
          const state = states[states.length - 1];
          if (state) point = step(own, state, second);
          states.push({ ...point, second });
        }
      run.push({ key: own, comes: before, goes: begun, states });
      if (own < last)
        point = step(own, states[states.length - 1]!, seconds[own + 1]!);
    }
    return run;
  }

  function step(
    key: number,
    state: IMassPoint & { readonly second: number },
    second: number,
  ): IMassPoint {
    const stretch: IMassStretch = stretches[inside[key]!]!;
    return second > state.second
      ? stepMassDrive(stretch, state.second, second, state, dropOf(stretch), !level, world)
      : state;
  }

  /** How far the mass hangs below its contacts. */
  function dropOf({ source: { contacts } }: IMassStretch): number {
    return meanHeight(contacts.flatMap(({ at: { corners } }) => corners)) - start.place.y;
  }

  /** The seconds from a key on at which the forces of a drive begin a new piece. */
  function listKnots(key: number): readonly number[] {
    const stretch: IMassStretch = stretches[inside[key]!]!;
    const { law, source: { applied, contacts } } = stretch;
    const [begin, finish]: readonly [number, number] = [seconds[key]!, seconds[key + 1]!];
    const curves = [
      ...applied.map(({ force }) => force),
      ...(law === "slides" || law === "rolls" ? contacts : []).flatMap(
        ({ slides = [], passes, moves }) => [
          ...slides.map(({ against }) => against),
          ...(passes ? [passes.along, passes.least, passes.most] : []),
          moves?.attitude ?? null,
        ],
      ),
    ].flatMap((curve) => (curve ? listCurveKnots(curve) : []));
    const swings: number[] = [];
    if (law === "swings") {
      const part: number = (2 * Math.PI) / (SWING * Math.sqrt(fall / dropOf(stretch)));
      for (let second: number = begin + part; second < finish; second += part)
        swings.push(second);
    }
    return sortSeconds(
      [begin, ...[...curves, ...swings].filter((second) => second > begin + near && second < finish - near)],
      near,
    );
  }

  /** Find how a run by known forces goes, from its first speed. */
  function findRun(key: number, last: number): readonly IDrive[] {
    const known: Vector | null = leaves[key]!;
    if (known) return driveFrom(key, last, known);
    // A pass that begins with it has the mean speed of all passes.
    const before: Vector = key
      ? V.add(slopeOver(key - 1), carriedAt(key - 1, seconds[key]!, "left").rate)
      : V.scale(V.subtract(only(end!.place), goes[0]!), 1 / (to - from));
    const onward: Vector = V.add(before, kicks[key]!);
    let led: boolean = false;
    for (let one: number = last; one <= count && !led; ++one) led = isAnchor(one);
    if (!led) {
      // The end of playback is not a landing. Only a flight with a receiving
      // support or an airborne goal needs a departure speed solved here.
      let flies: boolean = true;
      let released: boolean = last === count;
      for (let own: number = key; own < last && flies; ++own) {
        flies = lawOf(own) === "free";
        released &&= wanted[own + 1]!.length === 0;
      }
      if (!flies || released) return driveFrom(key, last, onward);
    }

    const still: readonly IDrive[] = driveFrom(key, last, NONE);
    const axes: readonly Vector[] = level ? [Y] : [X, Z];
    const moved = axes.map((axis) => driveFrom(key, last, axis));
    const solve = (target: Vector, own: number): Vector | null => solveMassRate(
      target,
      still[own - key]!.comes.place,
      axes.map((axis, index) => [axis, V.subtract(moved[index]![own - key]!.comes.place, still[own - key]!.comes.place)]),
      seconds[own]! - seconds[key]!,
    );
    let place: Vector = aim(key, last);
    if (!led) {
      const pushed: Vector = driveFrom(key, last, kicks[key]!)[last - key]!.comes.place;
      const alone: Vector = driveFrom(key, last, NONE, false)[last - key]!.comes.place;
      place = V.add(place, V.subtract(pushed, alone));
    }
    const land = (at: Vector): Vector => (last === count && end
      ? only(end.place)
      : settle(last, at));
    place = land(place);
    let rate: Vector = solve(place, last) ?? onward;
    let run: readonly IDrive[] = driveFrom(key, last, rate);
    // Places that are wanted on the way are met in turn, the strongest last, and then the landing.
    const inner: readonly number[] = run.slice(1, -1)
      .map(({ key: own }) => own)
      .filter((own) => wanted[own]!.length > 0)
      .sort((a, b) => rankOf(b) - rankOf(a));
    let turned: boolean = false;
    for (const own of inner) {
      const at: Vector = run[own - key]!.comes.place;
      const target: Vector = pull(own, at);
      const next: Vector | null = V.distance(target, at) > close ? solve(target, own) : null;
      if (!next) continue;
      [rate, turned] = [next, true];
      run = driveFrom(key, last, rate);
    }
    if (!turned) return run;
    const at: Vector = run[last - key]!.comes.place;
    const landed: Vector = land(at);
    const next: Vector | null = V.distance(landed, at) > close ? solve(landed, last) : null;
    return next ? driveFrom(key, last, next) : run;
  }

  /** The mean speed between a key and the next one, beside what carries the mass. */
  function slopeOver(key: number): Vector {
    const next: number = key + 1;
    return V.scale(
      V.subtract(
        V.subtract(comes[next]!, carriedAt(key, seconds[next]!, "left").place),
        V.subtract(goes[key]!, carriedAt(key, seconds[key]!, "right").place),
      ),
      1 / (seconds[next]! - seconds[key]!),
    );
  }

  /** Where a pass begins, so that its first and its last contacts bear the mass there. */
  function beginPass({ turn, back, shift }: IMassCourse.IRepeat): Vector {
    const way: Vector | null = leadAt(0);
    if (way) return way;
    const place: Vector = only(start.place);
    const near: Vector = settle(0, place);
    if (level) {
      const heights = heightsAt(stretches.length - 1, to, "left", V.add(turn(complete(0, near)), shift));
      return heights && !isDriven(count - 1)
        ? { x: 0, y: Math.min(Math.max(near.y, heights[0] - shift.y), heights[1] - shift.y), z: 0 }
        : near;
    }
    const wished: boolean = wanted[0]!.length > 0;
    const ahead: Vector = { ...start.place, x: near.x, z: near.z };
    const first = regionsAt(0, from, "right", ahead, wished);
    const last = regionsAt(count - 1, to, "left", V.add(turn(ahead), shift), wished);
    const turned = (region: NonNullable<typeof last>["whole"]): typeof region => ({
      corners: region.corners.map(({ x, z }) => back({ x: x - shift.x, y: 0, z: z - shift.z })),
      sides: region.sides.map(({ x, z, most }) => {
        const side: Vector = back({ x, y: 0, z });
        return { x: side.x, z: side.z, most: most - x * shift.x - z * shift.z };
      }),
    });
    const { x, z } = clampMassPlace(
      pull(0, place),
      [
        ...(first ? [first] : []),
        ...(last ? [{ whole: turned(last.whole), habit: last.habit && turned(last.habit) }] : []),
      ],
      wished ? "wished" : "kept",
      close,
    );
    return { x, y: 0, z };
  }

  /** Give the end of a pass the speed of its begin. A drive decides it, or else both ways beside it. */
  function tiePasses({ turn, back }: IMassCourse.IRepeat): void {
    const [begun, ended]: readonly [Vector | null, Vector | null] = [leaves[0]!, arrives[count]!];
    if (begun) {
      arrives[count] ??= turn(V.subtract(begun, kicks[0]!));
      return;
    }
    if (ended) {
      leaves[0] = V.add(back(ended), kicks[0]!);
      return;
    }
    const [before, after]: readonly [Vector, Vector] = [back(slopeOver(count - 1)), slopeOver(0)];
    const [one, two]: readonly [number, number] = [to - seconds[count - 1]!, seconds[1]! - from];
    const still: boolean = V.length(before) === 0 || V.length(after) === 0;
    const rate: Vector = still ? NONE : limitMonotoneTangents(
      [-one, 0, two],
      [V.scale(before, -one), NONE, V.scale(after, two)],
      [false, false],
      [before, V.scale(V.addScaled(V.scale(before, two), after, one), 1 / (one + two)), after],
    )[1]!;
    leaves[0] =
      V.add(V.add(rate, carriedAt(0, from, "right").rate), kicks[0]!);
    arrives[count] =
      V.add(turn(rate), carriedAt(count - 1, to, "left").rate);
  }

  function rankOf(key: number): number {
    return Math.min(...wanted[key]!.map(({ rank }) => rank));
  }

  /** Join the keys of a run that is led by them with cubics. */
  function joinKeys(first: number, last: number): readonly IPiece[] {
    // Beside what carries the mass and what joins, the keys lie on one smooth way.
    const own: { readonly second: number; readonly place: Vector; readonly passes?: boolean }[] = [{ second: seconds[first]!, place: NONE }];
    const lifts: Vector[] = [];
    for (let key: number = first; key < last; ++key) {
      const place: Vector = own[own.length - 1]!.place;
      const begun: Vector = carriedAt(key, seconds[key]!, "right").place;
      const ended: Vector = carriedAt(key, seconds[key + 1]!, "left").place;
      lifts.push(V.subtract(V.subtract(goes[key]!, begun), place));
      own.push({
        second: seconds[key + 1]!,
        // The mass balances on both sides of such a key, or nothing bounds its height there, and nothing leads it aside.
        passes: (level ? unbound[key + 1] : Boolean(leanOf(key) && leanOf(key + 1))) && !isAnchor(key + 1) && !entered[key + 1]?.joins.length,
        place: V.add(
          place,
          V.subtract(
            V.subtract(comes[key + 1]!, ended),
            V.subtract(goes[key]!, begun),
          ),
        ),
      });
    }
    const [ahead, ends]: readonly [Vector, Vector] = [
      carriedAt(first, seconds[first]!, "right").rate,
      carriedAt(last - 1, seconds[last]!, "left").rate,
    ];
    if (!arrives[last] && last < count) {
      // What makes the speed jump comes to the one that the mass had just before.
      const [one, two] = own.slice(-2);
      arrives[last] = V.add(ends, V.scale(V.subtract(two!.place, one!.place), 1 / (two!.second - one!.second)));
      leaves[last] = V.add(arrives[last]!, kicks[last]!);
    }
    const keys = easeMassKeys(
      own,
      leaves[first] ? V.subtract(leaves[first]!, ahead) : null,
      arrives[last] ? V.subtract(arrives[last]!, ends) : null,
      (rate, node, sign) => timeOf(rate, node.second, V.add(node.place, liftAt(node.second, sign)), sign),
      (second, node, rate, sign, chord) => {
        const key: number = keyAt(second);
        // A lean already carries the mass through the change of supports. Ease
        // only its offset here, without leaving a second turn just before the change.
        if (level || leanOf(key)) return chord;
        const lift: Vector = V.add(lifts[key - first]!, carriedAt(key, second, "right").place);
        const place: Vector = V.addScaled(V.add(node.place, lift), rate, (sign * Math.abs(second - node.second)) / 3);
        const found = regionsAt(key, second, "right", { ...place, y: guessHeight(second) }, true);
        const { x, z } = clampMassPlace(place, found ? [found] : [], "wished", close);
        return V.subtract({ x, y: 0, z }, lift);
      },
      // A mass that comes down and leaves again sinks once, as far as its chains allow, and never faster than it may fall.
      (from, to) => {
        const [comes, goes]: readonly [number, number] = [from.rate.y, to.rate.y];
        if (!level || comes >= 0 || goes <= 0) return false;
        const [length, numbers]: readonly [number, Float64Array] = [to.second - from.second, new Float64Array(4)];
        Cubic.writeCubicPiece(numbers, 0, length, from.place.y, comes, to.place.y, goes);
        const [begun, ended]: readonly number[] = [0, length].map((u) => Cubic.cubicAcceleration(numbers, 0, u));
        if (Math.min(begun!, ended!) < -fall * (1 - BORNE)) return false;
        const lowest: number = -comes / (numbers[2]! + Math.sqrt(numbers[2]! * numbers[2]! - 3 * numbers[3]! * comes));
        const second: number = from.second + lowest;
        const key: number = keyAt(second);
        const heights = heightsAt(inside[key]!, second, "right", level.read(second, "right").place);
        const y: number = Cubic.cubicValue(numbers, 0, lowest) + lifts[key - first]!.y + carriedAt(key, second, "right").place.y;
        return !heights || y >= heights[0];
      },
    );
    return keys.slice(1).map((key, index): IPiece => {
      const before = keys[index]!;
      const length: number = key.second - before.second;
      const numbers: Float64Array = new Float64Array(12);
      for (const [axis, name] of (["x", "y", "z"] as const).entries())
        Cubic.writeCubicPiece(numbers, 4 * axis, length, before.place[name], before.rate[name], key.place[name], key.rate[name]);
      const number: number = keyAt((before.second + key.second) / 2);
      const lift: Vector = lifts[number - first]!;
      return {
        from: before.second,
        to: key.second,
        read: (second, side) => {
          const u: number = second - before.second;
          const { place, rate }: IMassPoint = carriedAt(number, second, side);
          const readBy = (law: typeof Cubic.cubicValue): Vector => ({
            x: law(numbers, 0, u),
            y: law(numbers, 4, u),
            z: law(numbers, 8, u),
          });
          return {
            place: V.add(V.add(readBy(Cubic.cubicValue), lift), place),
            rate: V.add(readBy(Cubic.cubicRate), rate),
          };
        },
      };
    });

    function keyAt(second: number): number {
      let low: number = first;
      let high: number = last - 1;
      while (low < high) {
        const middle: number = (low + high + 1) >> 1;
        if (seconds[middle]! <= second) low = middle;
        else high = middle - 1;
      }
      return low;
    }

    /** What stands between the smooth way and the world at one end of the run. */
    function liftAt(second: number, sign: 1 | -1): Vector {
      const key: number = sign > 0 ? first : last - 1;
      return V.add(
        lifts[key - first]!,
        carriedAt(key, second, sign > 0 ? "right" : "left").place,
      );
    }
  }

  /**
   * Seconds in which a rate at one end of a run is taken up.
   *
   * Upright it is the time that leaves a part of the weight on the contacts to its end, but no longer than
   * the reach of the chains allows. Level it is that of a body that tips over its contacts.
   */
  function timeOf(
    rate: Vector,
    second: number,
    place: Vector,
    sign: 1 | -1,
  ): number {
    if (!(fall > 0)) return Infinity;
    const key: number = sign > 0
      ? seconds.findIndex((one) => Math.abs(one - second) <= near)
      : seconds.findIndex((one) => Math.abs(one - second) <= near) - 1;
    const { contacts } = stretches[inside[key]!]!.source;
    if (!level) {
      const ground: number = contacts.length
        ? meanHeight(contacts.flatMap(({ at: { corners } }) => corners))
        : 0;
      const height: number = Math.abs(guessHeight(second) - ground);
      return 3 * Math.sqrt(height / fall);
    }
    // A cubic from a rate `r` back to its height presses `2 r / T` less than the weight at its end.
    const time: number = (2 * Math.abs(rate.y)) / (fall * (1 - BORNE));
    const side: AutoMovieCompilerSide = sign > 0 ? "right" : "left";
    const heights = heightsAt(inside[key]!, second, side, level.read(second, side).place);
    if (!heights) return time;
    const room: number = rate.y * sign < 0 ? place.y - heights[0] : heights[1] - place.y;
    return Math.min(time, Math.max(HARD * time, room / (DIP * Math.abs(rate.y))));
  }

  function meanHeight(places: readonly Vector[]): number {
    return places.reduce((sum, place) => sum + frame.enter(place).y, 0) / places.length;
  }
}

/** The movement by known forces at one key and up to the next one. */
interface IDrive {
  readonly key: number;

  /** Before what joins and pushes there, and behind it. */
  readonly comes: IMassPoint;
  readonly goes: IMassPoint;

  /** Where the forces begin a new piece. Empty at the last key. */
  readonly states: readonly (IMassPoint & { readonly second: number })[];
}

/** A time over which the movement has one formula. */
interface IPiece {
  readonly from: number;
  readonly to: number;
  readonly read: (second: number, side: AutoMovieCompilerSide) => IMassPoint;
}
