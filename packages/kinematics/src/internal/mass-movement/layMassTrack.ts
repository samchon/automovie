import {
  AutoMovieGeometryMath,
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { easePinnedHeights } from "../leg-solving/easePinnedHeights";
import { BORNE } from "./BORNE";
import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWant } from "./IMassWant";
import type { IMassWorld } from "./IMassWorld";
import type { IMovingContact } from "./IMovingContact";
import { boundUnilateralFall } from "./boundUnilateralFall";
import { breakFall } from "./breakFall";
import { clampMassPlace } from "./clampMassPlace";
import { cutVectorTerms } from "./cutVectorTerms";
import { easeMassKeys } from "./easeMassKeys";
import { foldedHeight } from "./foldedHeight";
import { followMassLeads } from "./followMassLeads";
import { groupMassWants } from "./groupMassWants";
import { joinMass } from "./joinMass";
import { joinSeconds } from "./joinSeconds";
import { landingHeight } from "./landingHeight";
import { listCurveKnots } from "./listCurveKnots";
import { listSwingKnots } from "./listSwingKnots";
import { nearestOf } from "./nearestOf";
import { outlineMassRegion } from "./outlineMassRegion";
import { pullMassPlace } from "./pullMassPlace";
import { raiseMassPlace } from "./raiseMassPlace";
import { reachedHeights } from "./reachedHeights";
import { readInnerRate } from "./readInnerRate";
import { readMassBase } from "./readMassBase";
import { readPressure } from "./readPressure";
import { solveMassRate } from "./solveMassRate";
import { sortSeconds } from "./sortSeconds";
import { stepMassDrive } from "./stepMassDrive";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };
const [X, Y, Z]: readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 1, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/** Part of a direction below which it asks nothing of the level way, or of the height. */
const ASIDE: number = 1e-6;

/** Deepest place of a cubic that leaves a key with a rate and comes back to it, by rate and time. */
const DIP: number = 4 / 27;

/** Least part of its time in which a landing is taken up. It loads the contacts with 9 weights. */
const HARD: number = (1 - BORNE) / 4;

/** Seconds, as a part of a stretch, over which the change of a rate is read. */
const BESIDE: number = AutoMovieGeometryMath.pow(2, -12);

/**
 * Lay the level way of a common mass, or its height, through keys.
 *
 * A key stands at each change of what bears the mass, at each wish and at both ends. Between a key
 * and the next place that is wanted the mass goes on evenly beside what carries it, and each key
 * is brought to where its contacts bear the mass. The keys are joined by cubics that do not run
 * beyond them. Where the chains do not reach the height between two keys, another one stands at the
 * second at which they lack the most.
 *
 * Where forces alone decide the movement, as in the air, on a slide or on a swing, it follows from
 * them, and its first speed is the one that gets to the key behind it. A run from the begin of the
 * group has the speed of that, and arrives where it does.
 *
 * Contacts without a joint to the root have the mass at their own place and speed wherever they hold it. So a
 * mass that is borne comes to their begin with both. One that lands on them out of the air arrives as it
 * falls, and goes on with them.
 *
 * Over even ground the mass balances on a way of its own. There a key stands on that way, and only
 * what is wanted, a given speed and a push lead it aside.
 *
 * @param level The level way for the height, or `null` where the level way itself is asked for.
 * @param leans The ways on which the mass balances, by stretch.
 * @param burdens What other groups lay on this one, for a place of its centre.
 * @param leads What contacts without a joint to the root settle, by stretch.
 * @param candidates Sorted reach samples shared only while lowering this same track.
 * @param lowered More seconds at which the height has a key, because the chains did not reach it there without one.
 */
export function layMassTrack(
  course: IMassCourse,
  world: IMassWorld,
  carry: (
    stretch: number,
    second: number,
    side: AutoMovieCompilerSide,
    bearer?: IMassTrack.Bearer,
  ) => IMassPoint,
  level: IMassTrack | null,
  leans: readonly (IMassLean | null)[],
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
  ) => readonly IMassBurden[],
  leads: readonly (readonly IMassLed[])[],
  lowered: readonly number[] = [],
  candidates?: readonly number[],
): IMassTrack {
  const { stretches, start, end, wants, base } = course;
  const { frame, fall, near, close } = world;
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const seconds: readonly number[] = joinSeconds(
    [
      from,
      ...stretches.map((one) => one.end),
      ...wants.map(({ second }) => second),
      ...(base ? listCurveKnots(base, from, to) : []),
    ].filter((second) => second >= from && second <= to),
    lowered.filter((second) => second > from && second < to),
    near,
    near,
  );
  const count: number = seconds.length - 1;
  world.work?.debit("attempts");
  world.work?.debit("operations", seconds.length);
  // Every stretch boundary is present. Its outgoing side owns the
  // interval even when there is no representable interior second.
  const inside: readonly number[] = seconds.slice(0, -1).map(findStretch);
  const lawOf = (key: number): IMassStretch["law"] | undefined => stretches[inside[key]!]?.law;
  const isDriven = (key: number): boolean => {
    const law: IMassStretch["law"] | undefined = lawOf(key);
    return !base &&
      law !== undefined &&
      (level ? law === "free" : law !== "borne");
  };
  const wanted = groupMassWants(seconds, wants, near, (one) =>
    one.along.some(({ direction }) => AutoMovieGeometryVector3.length(only(direction)) > ASIDE),
  );
  /** The stretch that begins at a key, with all that sets in there. */
  const entered: readonly (IMassStretch | null)[] = seconds.map((_, key) =>
    (key < count && inside[key] !== inside[key - 1]
      ? stretches[inside[key]!]!
      : null),
  );
  // A future anchor and the preceding joins depend only on the keys. A
  // return from beside a lean also depends on the current offset, so keep
  // the possible stops and still decide each return with that offset.
  const anchors = new Int32Array(count + 2);
  anchors[count + 1] = count + 1;
  const joins = new Int32Array(count + 1);
  const stops = !level && !base && leans.some(Boolean)
    ? {
        entered: new Int32Array(count + 1),
        possible: new Int32Array(count + 1),
        asked: new Int32Array(count + 1),
      }
    : null;
  for (let key: number = count; key >= 0; --key) {
    const led: boolean = setsIn(key);
    anchors[key] = (key === count && end !== null) || led ||
      (wanted[key]!.length > 0 && !(isDriven(key - 1) && isDriven(key)))
      ? key : anchors[key + 1]!;
    if (stops) {
      stops.entered[key] = key === count || led ? key : stops.entered[key + 1]!;
      stops.possible[key] = key === count || led || wanted[key]!.length ||
        leanOf(key - 1)?.run !== leanOf(key)?.run ? key : stops.possible[key + 1]!;
    }
  }
  for (let key: number = 1; key <= count; ++key) {
    joins[key] = entered[key - 1]?.joins.length ? key - 1 : joins[key - 1]!;
    if (stops)
      stops.asked[key] = wanted[key]!.length ? key : stops.asked[key - 1]!;
  }
  const isAnchor = (key: number): boolean => anchors[key] === key;
  const kicks: readonly IAutoMovieVector3[] = entered.map((one) =>
    (one
      ? only(
          AutoMovieGeometryVector3.scale(
            one.pushes.reduce(
              (sum, { impulse }) => AutoMovieGeometryVector3.add(sum, frame.enter(impulse)),
              NONE,
            ),
            1 / one.source.mass,
          ),
        )
      : NONE),
  );

  // Each key has a place and a rate before what joins and pushes there, and one behind it.
  const comes: IAutoMovieVector3[] = [only(start.place)];
  const goes: IAutoMovieVector3[] = [];
  const arrives: (IAutoMovieVector3 | null)[] = [only(start.rate)];
  const leaves: (IAutoMovieVector3 | null)[] = [];
  const drives: IDrive[] = [];
  /** Whether the reach of the chains leaves the height at a key as it comes. */
  const unbound: boolean[] = [];
  const caps: readonly number[] = level && !base ? listCaps() : [];
  // Reach probes lie strictly inside a span. They may temporarily lower the
  // mass but should not replace its standing height after that excursion.
  const temporary = new Set(lowered);
  let standing = 0;
  let origin: number = 0;
  enter(0);
  for (let key: number = 0; key < count;) {
    if (key === origin || !temporary.has(seconds[key]!)) standing = key;
    if (!isDriven(key)) {
      const next: number = key + 1;
      const aimed: IAutoMovieVector3 = aim(key, next);
      const low: IAutoMovieVector3 = isAnchor(next) ? aimed : lower(key, next, aimed);
      comes[next] =
        next === count && end ? only(end.place) : meetLeads(next, settle(next, low));
      unbound[next] =
        level !== null && !base && aimed.y <= caps[next]! && AutoMovieGeometryVector3.distance(comes[next]!, low) <= close;
      arrives[next] = next === count && end ? only(end.rate) : null;
      enter(next);
      if (isAnchor(next) || entered[next]?.joins.length) origin = next;
      key = next;
      continue;
    }
    let last: number = key;
    while (last < count && isDriven(last)) ++last;
    const run: readonly IDrive[] = findRun(key, last);
    leaves[key] = run[0]!.goes.rate;
    arrives[key] = AutoMovieGeometryVector3.subtract(leaves[key]!, kicks[key]!);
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
          read: (second) => {
            const nextState = states[number + 1];
            if (second === (nextState?.second ?? seconds[next])) {
              const { place, rate } = nextState ?? drives[next]!.comes;
              return { place, rate };
            }
            return step(index, state, second);
          },
        });
      first = next;
    } else if (next === count || isDriven(next) || breaks(next)) {
      for (const piece of joinKeys(first, next)) pieces.push(piece);
      first = next;
    }
  }
  const looked = candidates ?? (level && !base && stretches.some(({ source }) => source.reaches?.length)
    ? reachSamples(level)
    : []);
  const unreached: readonly number[] = listUnreached();
  return unreached.length > 0
    ? layMassTrack(
        course,
        world,
        carry,
        level,
        leans,
        burdens,
        leads,
        [...lowered, ...unreached],
        looked,
      )
    : { seconds: [...pieces.map((piece) => piece.from), to], read };

  function read(second: number, side: AutoMovieCompilerSide, bearer?: IMassTrack.Bearer): IMassPoint {
    let [low, high]: [number, number] = [0, pieces.length];
    while (high - low > 1) {
      const middle: number = (low + high) >> 1;
      const begun: number = pieces[middle]!.from;
      if (side === "left" ? begun < second : begun <= second) low = middle;
      else high = middle;
    }
    const piece: IPiece = pieces[low]!;
    return piece.read(Math.min(Math.max(second, piece.from), piece.to), side, bearer);
  }

  /** A moving support can bend the reach between two level keys. Probe its
   * own knots too. The joint rise already carries the mass at shared knots.
   * Count each second once, even for several pins on the same support. */
  function reachSamples(track: IMassTrack): readonly number[] {
    const samples = new Set(track.seconds);
    for (const [index, lean] of leans.entries()) {
      if (!lean) continue;
      const { begin, end, source: { reaches } } = stretches[index]!;
      if (!reaches?.length) continue;
      // A fixed chain can be longest between two reachable ends as
      // the centre turns over the pressure track.
      const fixed: boolean = reaches.some((reach) => reach.fixed);
      let before: number = begin;
      for (const second of lean.seconds) {
        if (fixed) samples.add(before + (second - before) / 2);
        samples.add(second);
        before = second;
      }
      if (fixed) samples.add(before + (end - before) / 2);
    }
    for (const [index, { begin, end, law, source: { reaches, rise } }] of stretches.entries()) {
      if (law !== "borne" || !reaches?.length) continue;
      const carried = rise && !leads[index]?.some(({ upright }) => upright)
        ? new Set(listCurveKnots(rise, begin, end))
        : null;
      const centres = new Map<typeof reaches[number]["middle"], boolean>();
      for (const { middle, fixed } of reaches)
        centres.set(middle, fixed || centres.get(middle) === true);
      for (const [middle, fixed] of centres) {
        const knots = listCurveKnots(middle, begin, end).filter((at) => begin < at && at < end);
        for (const second of knots)
          if (!carried?.has(second)) samples.add(second);
        // A cubic can dip and recover with equal values at both ends
        // and the midpoint. A fixed chain also shortens as its middle
        // moves to either side. The written curve is checked separately.
        let from = begin;
        for (const to of [...knots, end]) {
          if (to <= from) continue;
          const terms = cutVectorTerms(middle, { begin: from, end: to }).map(frame.enter);
          for (const axis of ["y", "x", "z"] as const) {
            if (!fixed && axis !== "y") break;
            if (terms[2]![axis] === 0 && terms[3]![axis] === 0) continue;
            const component = Float64Array.from(terms, (one) => one[axis]);
            const { leastAt, greatestAt } = AutoMovieGeometryCubicPieceOperations.cubicRange(component, 0, 0, 1);
            if (0 < leastAt && leastAt < 1) samples.add(from + (to - from) * leastAt);
            if (axis !== "y" && 0 < greatestAt && greatestAt < 1)
              samples.add(from + (to - from) * greatestAt);
          }
          from = to;
        }
      }
    }
    return [...samples].sort((a, b) => a - b);
  }

  /**
   * The seconds at which the chains reach the height least, one between two keys, where they do not reach it.
   *
   * The way between two keys knows nothing of the chains, which reach less the farther the level way
   * goes aside. That way bends at its knots, so these are looked at. A key at each of them would have a
   * mass that comes down rest there each time, and it would go down long before it has to.
   */
  function listUnreached(): readonly number[] {
    if (!level || !looked.length) return [];
    world.work?.debit("operations", looked.length);
    let next: number = 0;
    return inside.flatMap((stretch, key) => {
      while (next < looked.length && looked[next]! <= seconds[key]! + near)
        ++next;
      const until: number = seconds[key + 1]! - near;
      if (isDriven(key) || !stretches[stretch]!.source.reaches?.length)
        return [];
      let [worst, most]: [number | null, number] = [null, world.tolerance];
      for (; next < looked.length && looked[next]! < until; ++next) {
        const second: number = looked[next]!;
        const place = level.read(second, "left").place;
        const over: number = read(second, "left").place.y -
          (heightsAt(stretch, second, "left", place)?.[1] ?? Infinity);
        if (over > most) [worst, most] = [second, over];
      }
      return worst === null ? [] : [worst];
    });
  }

  function only({ x, y, z }: IAutoMovieVector3): IAutoMovieVector3 {
    return level ? { x: 0, y, z: 0 } : { x, y: 0, z };
  }

  /** Whether a run of keys ends at one between two others: a contact at the root sets in, or the speed jumps by a push or by what carries the mass. */
  function breaks(key: number): boolean {
    return setsIn(key) || AutoMovieGeometryVector3.length(kicks[key]!) > 0 || AutoMovieGeometryVector3.distance(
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
    bearer?: IMassTrack.Bearer,
  ): IMassPoint {
    const { place, rate }: IMassPoint = carry(inside[key]!, second, side, bearer);
    return { place: only(place), rate: only(rate) };
  }

  /** Where what carries the mass is at a key, as seen before it. */
  function carriedBefore(key: number): IAutoMovieVector3 {
    return carriedAt(Math.max(0, key - 1), seconds[key]!, "left").place;
  }

  /** Complete a level place by its height, or a height by its level place. */
  function complete(key: number, place: IAutoMovieVector3): IAutoMovieVector3 {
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

  function pull(key: number, place: IAutoMovieVector3): IAutoMovieVector3 {
    const own: readonly IMassWant[] = wanted[key]!;
    if (!own.length) return place;
    if (level) return only(raiseMassPlace(complete(key, place), own));
    // A lean already follows the level part of a slanted wish. Project from the
    // preceding anchor along that part, so the height still to be raised does not move it twice.
    const first: IAutoMovieVector3 | undefined = leadAt(key) ? goes[origin] : undefined;
    const before: IAutoMovieVector3 = own.flatMap(({ along }) => along).reduce(
      (from: IAutoMovieVector3, { direction }) => {
        const part: IAutoMovieVector3 = only(direction);
        const square: number = AutoMovieGeometryVector3.dot(part, part);
        return first && Math.abs(direction.y) > ASIDE && square > ASIDE * ASIDE
          ? AutoMovieGeometryVector3.addScaled(
              from,
              part,
              AutoMovieGeometryVector3.dot(AutoMovieGeometryVector3.subtract(first, from), part) / square,
            )
          : from;
      },
      place,
    );
    return only(pullMassPlace(complete(key, before), own));
  }

  /**
   * Bring the place before a key to what is wanted there, and then to where it is borne. A mass that
   * comes on the way on which it balances is as near to it already as its supports bear.
   */
  function settle(key: number, place: IAutoMovieVector3): IAutoMovieVector3 {
    const wished: boolean = wanted[key]!.length > 0;
    const asked: IAutoMovieVector3 = pull(key, place);
    // A requested height needs room both to brake after an earlier
    // reach and to descend under gravity before the next one.
    let pulled = asked;
    if (wished && level && !base && !isDriven(key - 1) && fall > 0) {
      const before = key - 1;
      if (temporary.has(seconds[before]!)) pulled = lower(before, key, asked);
      else {
        const cap = caps[key]!;
        const settled = before > 0 && !isDriven(before - 1) &&
          (wanted[before]!.length > 0 || !unbound[before]) &&
          !entered[before]?.joins.length && !entered[key]?.joins.length && !isDriven(key);
        if (asked.y > cap || settled) {
          const start = carriedAt(before, seconds[before]!, "right");
          const stop = carriedAt(before, seconds[key]!, "left");
          const resting = goes[before]!.y + stop.place.y - start.place.y;
          const allowance = fallOver(before);
          // Do not move an impossible descent to the preceding span.
          const height = Math.min(asked.y, Math.max(resting - allowance, cap));
          pulled = { ...asked, y: height };
          if (settled && height > resting + allowance && !breaks(before) &&
            (key === count || !breaks(key)) && slopeOver(before - 1).y <= 0) {
            // A reversal after a low reach or wish leaves from rest. Keep
            // climbing toward a higher target or braking in two pieces when possible.
            const next = anchors[key + 1]!;
            const rising = next <= count && (next === count && end
              ? end.place.y > height
              : pull(next, pulled).y > height);
            if (!rising && !breakFall(
              { second: seconds[before]!, place: NONE, rate: NONE },
              { second: seconds[key]!, place: { ...NONE, y: height - resting }, rate: NONE },
              greatestFall(before), (2 * fall * (1 - BORNE)) / HARD,
            ))
              pulled = { ...pulled, y: resting + allowance };
          }
        }
      }
    }
    const way: IAutoMovieVector3 | null = leadAt(key);
    if (!way) return bound(key, pulled, wished || base !== null);
    // Only the way beside a base is laid without what is wanted. A flight between two supports of a lean lands
    // where they catch it, and not only where they lie under it.
    if (!base && (leanOf(key - 1) || !isDriven(key - 1))) return place;
    if (!wished) return pulled;
    // On its way the mass may be beside its supports, so it is never held farther off than there.
    const borne: IAutoMovieVector3 = bound(key, pulled, true);
    return AutoMovieGeometryVector3.distance(way, pulled) < AutoMovieGeometryVector3.distance(borne, pulled) ? way : borne;
  }

  /** What contacts without a joint to the root settle here in the time behind a key. */
  function leadsBehind(key: number): readonly IMassLed[] {
    return (leads[inside[key]!] ?? []).filter((one) => (level
      ? one.upright
      : one.level.length > 0));
  }

  /**
   * Whether such contacts begin to settle something at a key. What joins there moves the common centre, so
   * they say nothing of it before.
   */
  function setsIn(key: number): boolean {
    return key > 0 &&
      key < count &&
      inside[key] !== inside[key -
      1] &&
      !entered[key]!.joins.length &&
      leadsBehind(key).length > leadsBehind(key - 1).length;
  }

  /** Bring what is known of the mass at a key to what such contacts settle of it on one side. */
  function followLeads(
    key: number,
    side: AutoMovieCompilerSide,
    point: IMassPoint,
  ): IMassPoint {
    const [second, own]: readonly [number, readonly IMassLed[]] = [
      seconds[key]!,
      leadsBehind(side === "left" ? key - 1 : key),
    ];
    return own.length
      ? followMassLeads(
          own,
          point,
          own.map(({ read }) => read(second, side)),
          level && level.read(second, side),
        )
      : point;
  }

  /** Leave a key where such contacts have the mass on either side of it. No other contact, no wish and no reach takes the root off them. */
  function meetLeads(key: number, place: IAutoMovieVector3): IAutoMovieVector3 {
    const before: IMassPoint = followLeads(key, "left", { place, rate: NONE });
    return (setsIn(key) ? followLeads(key, "right", before) : before).place;
  }

  /**
   * Bring a height that nobody states so low that what bears the mass never has to pull it down.
   *
   * One cubic goes the way `D` over the time `T` between the rates `r` and `s`. At its ends it asks
   * for no more than a part `g` of the fall, which leaves the rest of the weight on the contacts, where `(4 r + 2 s) T - g T² <= 6 D <= (2 r + 4 s) T + g T²`. So a
   * mass that comes down goes on down until it can rest, and one that has to be low soon is low
   * in time.
   */
  function lower(key: number, next: number, place: IAutoMovieVector3): IAutoMovieVector3 {
    if (level && !base && fall > 0) {
      const [begun, ended]: readonly [IMassPoint, IAutoMovieVector3] = [
        carriedAt(key, seconds[key]!, "right"),
        carriedAt(key, seconds[next]!, "left").place,
      ];
      const rate: number = leaves[key] ? leaves[key]!.y - begun.rate.y : 0;
      // One that its chains stop goes on from there at rest.
      const time: number = seconds[next]! - seconds[key]!;
      const stopped: number | null = rate < 0
        ? sinkTime(key, seconds[key]!, rate, goes[key]!.y)
        : null;
      const taken: number = stopped !== null && stopped < time ? stopped : time;
      // Recovery from a temporary low point also needs time to brake.
      // From rest the same cubic bound holds in reverse.
      const rests: number = rate < 0 || (rate === 0 && temporary.has(seconds[key]!))
        ? goes[key]!.y + ended.y - begun.place.y + (rate * taken) / 3 + fallOver(key, taken < time ? time - taken : time)
        : Infinity;
      return { ...place, y: Math.min(place.y, rests, caps[next]!) };
    }
    return place;
  }

  /** The greatest height at each key from which the mass still gets under all that its reach allows later. */
  function listCaps(): readonly number[] {
    const found: number[] = seconds.map(() => Infinity);
    for (let key: number = count; key > 0; --key) {
      if (!isDriven(key - 1))
        found[key] = Math.min(found[key]!, reachAt(key - 1, key, "left"));
      if (key === count || isDriven(key)) continue;
      // A mass that joins there moves the common centre, so what bounds it later says nothing before.
      const later: number = entered[key + 1]?.joins.length
        ? Infinity
        : found[key + 1]!;
      const joined: boolean = Boolean(entered[key]?.joins.length);
      if (!joined) {
        const rightReach: number = reachAt(key, key, "right");
        let futureCap: number = Infinity;
        if (fall > 0 && later < Infinity) {
          const shift: number = carriedAt(key, seconds[key + 1]!, "left").place.y -
            carriedAt(key, seconds[key]!, "right").place.y;
          futureCap = later - shift + fallOver(key);
        }
        found[key] = Math.min(found[key]!, rightReach, futureCap);
      }
    }
    return found;
  }

  /** The greatest height that the chains between a key and the next one allow at one of both. */
  function reachAt(
    key: number,
    at: number,
    side: AutoMovieCompilerSide,
  ): number {
    const reaches = stretches[inside[key]!]!.source.reaches;
    if (!reaches?.length) return Infinity;
    const point = level!.read(seconds[at]!, side);
    const high = heightsAt(inside[key]!, seconds[at]!, side, point.place)?.[1] ?? Infinity;
    if (side !== "right" || !entered[key] || isDriven(key - 1) || high === Infinity)
      return high;
    return landingHeight(
      reaches, stretches[inside[key - 1]!]!.source.reaches, seconds[at]!, point, frame, high,
    );
  }

  /** How far the mass gets down between a key and the next one, from rest to rest, by what it leaves of its weight and what pulls it. */
  function fallOver(
    key: number,
    time: number = seconds[key +
    1]! -
    seconds[key]!,
  ): number {
    return (time * time * greatestFall(key)) / 6;
  }

  /** The downward acceleration behind a key by what the mass leaves of its weight and what pulls it. */
  function greatestFall(key: number): number {
    const { holders, source: { contacts, mass } } = stretches[inside[key]!]!;
    const pull: number = contacts.reduce(
      (sum, { at }) => sum + (at.normal === null ? Infinity : (at.pull ?? 0)),
      holders.length > 0 ? Infinity : 0,
    );
    return fall * (1 - BORNE) + pull / mass;
  }

  /** The way on which the mass balances in the time behind a key. */
  function leanOf(key: number): IMassLean | null {
    return level || key < 0 || key >= count ? null : leans[inside[key]!]!;
  }

  /** Where the mass balances at a key, as seen before it if it does so there, or `null`. */
  function leadAt(key: number): IAutoMovieVector3 | null {
    const [before, after]: readonly (IMassLean | null)[] = [
      leanOf(key - 1),
      leanOf(key),
    ];
    return before
      ? before.read(seconds[key]!, "left").place
      : after && after.read(seconds[key]!, "right").place;
  }

  /**
   * Where the mass is at a key on the way on which it balances.
   *
   * That way comes as near to what is wanted as the supports bear, so no wish leads the mass beside it.
   * Where a landing or a contact at the root has left it there, a load that goes as far aside bears it on,
   * and only the borders of the supports bring it back. A stated end takes it to its place, evenly in time as far as
   * these borders allow, and so does a contact without a joint to the root that sets in. The next wish brings it
   * back onto its way, unless what is wanted lies nearer to where the load beside that way bears it. Where no wish
   * follows, the place that was wanted last does so by the end of the way.
   */
  function aimLeant(way: IAutoMovieVector3, last: number, key: number): IAutoMovieVector3 {
    const before: IMassLean | null = leanOf(last);
    if (before?.run !== (leanOf(key - 1) ?? leanOf(key))!.run) return way;
    const aside: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(
      goes[last]!,
      before.read(seconds[last]!, "right").place,
    );
    const isAside: boolean = AutoMovieGeometryVector3.length(aside) > close;
    let stop: number = isAside ? stops!.possible[key]! : stops!.entered[key]!;
    if (isAside)
      while (stop < count && !setsIn(stop) && !comesBack(stop)) {
        // Each run number occurs on one contiguous set of stretches.
        if (leanOf(stop)?.run !== before.run) return bearAside(key, way, aside);
        stop = stops!.possible[stop + 1]!;
      }
    if (
      (stop < count ||
      end ||
      (isAside &&
      comesBack(stop))) &&
      leanOf(stop - 1)?.run === before.run
    ) {
      const there: IAutoMovieVector3 = leadAt(stop)!;
      const share: number = (seconds[key]! -
        seconds[last]!) /
        (seconds[stop]! -
        seconds[last]!);
      const met: IAutoMovieVector3 = stop === count && end
        ? only(end.place)
        : setsIn(stop)
          ? meetLeads(stop, there)
          : there;
      if (key === stop) return met;
      const beside: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(
        AutoMovieGeometryVector3.scale(aside, 1 - share),
        AutoMovieGeometryVector3.subtract(met, there),
        share,
      );
      return AutoMovieGeometryVector3.length(beside) > close ? bearAside(key, way, beside) : way;
    }
    return isAside ? bearAside(key, way, aside) : way;

    /** Where a load that goes as far aside bears the mass, or its way where the borders keep it farther off than that. */
    function bearAside(at: number, own: IAutoMovieVector3, by: IAutoMovieVector3): IAutoMovieVector3 {
      const led: IAutoMovieVector3 = AutoMovieGeometryVector3.add(own, by);
      const borne: IAutoMovieVector3 = bound(at, led, true, false);
      return AutoMovieGeometryVector3.distance(own, led) < AutoMovieGeometryVector3.distance(borne, led) ? own : borne;
    }

    /** Whether its way has the mass nearer to what is wanted at a key than a load beside it would. */
    function comesBack(at: number): boolean {
      let asked: number = at;
      if (
        !wanted[at]!.length &&
        (at === count ||
        leanOf(at)?.run !== before!.run)
      )
        asked = stops!.asked[at]!;
      const own: IAutoMovieVector3 | null = wanted[asked]?.length ? leadAt(at) : null;
      if (!own) return false;
      // What was wanted before goes on with what carries the mass.
      const gone: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(carriedBefore(at), carriedBefore(asked));
      const missOf = (place: IAutoMovieVector3): number => {
        const then: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(place, gone);
        return AutoMovieGeometryVector3.distance(then, pull(asked, then));
      };
      return missOf(own) < missOf(bearAside(at, own, aside));
    }
  }

  /**
   * Bring a place at a key to where the contacts bear it.
   *
   * @param isEither Whether those on one side of the key may do so alone.
   */
  function bound(
    key: number,
    place: IAutoMovieVector3,
    wished: boolean,
    isEither: boolean = wished &&
    !base,
  ): IAutoMovieVector3 {
    const joined: IMassStretch | null = key > 0 && entered[key]?.joins.length
      ? entered[key]!
      : null;
    const [shift, unit]: readonly IAutoMovieVector3[] = joined
      ? [NONE, { x: 1, y: 1, z: 1 }].map(
          (one) => joinMass(joined, { place: one, rate: NONE }, frame).place,
        )
      : [NONE, { x: 1, y: 1, z: 1 }];
    // What bounds the mass behind the key is turned to the mass before it.
    const kept: number = unit!.x - shift!.x;
    const sides: readonly (readonly [key: number, side: AutoMovieCompilerSide])[] =
      [
        [key - 1, "left"],
        [key, "right"],
      ];
    if (level) {
      const hasReach: boolean = sides.some(
        ([own]) => own >= 0 && own < count && !isDriven(own) && Boolean(stretches[inside[own]!]!.source.reaches?.length),
      );
      if (!hasReach) return { x: 0, y: place.y, z: 0 };
      let [least, most]: [number, number] = [-Infinity, Infinity];
      const before: IAutoMovieVector3 = complete(key, place);
      for (const [own, side] of sides) {
        const behind: boolean = side === "right" && kept > 0;
        const heights = own < 0 || own >= count || isDriven(own)
          ? null
          : heightsAt(
              inside[own]!,
              seconds[key]!,
              side,
              behind && joined
                ? joinMass(joined, { place: before, rate: NONE }, frame).place
                : before,
            );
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
      const found = regionsAt(
        own,
        seconds[key]!,
        side,
        complete(key, place),
        wished,
      );
      if (!found) return [];
      if (side === "left" || kept <= 0 || !joined) return [found];
      const turn = (
        region: NonNullable<typeof found>["whole"],
      ): typeof region => ({
        corners: region.corners.map(({ x, z }) => ({
          x: (x - shift!.x) / kept,
          z: (z - shift!.z) / kept,
        })),
        sides: region.sides.map(({ x, z, most }) => ({
          x,
          z,
          most: (most - x * shift!.x - z * shift!.z) / kept,
        })),
      });
      return [
        { whole: turn(found.whole), habit: found.habit && turn(found.habit) },
      ];
    });
    const clamp = (own: typeof regions): IAutoMovieVector3 => {
      const { x, z } = clampMassPlace(
        place,
        own,
        wished ? "wished" : "kept",
        close,
      );
      return { x, y: 0, z };
    };
    // A place that is wanted where contacts come or go has to be borne by those on one side only.
    return isEither && regions.length > 1
      ? nearestOf(
          place,
          regions.map((one) => clamp([one])),
        )
      : clamp(regions);
  }

  /** The heights that the chains of a stretch allow over a level place, or `null` for all. */
  function heightsAt(
    stretch: number,
    second: number,
    side: AutoMovieCompilerSide,
    place: IAutoMovieVector3,
  ): readonly [number, number] | null {
    return reachedHeights(
      stretches[stretch]!.source.reaches,
      second,
      side,
      place,
      frame,
    );
  }

  /** What bears the mass at a second within the time behind a key, or nothing. */
  function regionsAt(
    key: number,
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
    wished: boolean,
  ) {
    if (key < 0 || key >= count) return null;
    const stretch: IMassStretch = stretches[inside[key]!]!;
    const { law, holders, source: { contacts } } = stretch;
    // One that another holds may be wanted outside its own contacts, because the hold gives the rest.
    if (
      law !== "borne" ||
      !contacts.length ||
      (wished &&
      holders.length &&
      !base)
    )
      return null;
    let change: IAutoMovieVector3;
    if (base && !leanOf(key)) {
      change = only(readMassBase(base, frame, second, side).change);
    } else if (
      !leanOf(key) &&
      stretch.law === "borne" &&
      contacts.every((
      { moves, patches }: IMovingContact,
    ) => !moves && !patches)
    ) {
      change = NONE;
    } else {
      const beside: number = BESIDE *
        (stretch.end -
        stretch.begin) *
        (side === "left" ? -1 : 1);
      change = AutoMovieGeometryVector3.scale(
        AutoMovieGeometryVector3.subtract(
          carriedAt(key, second + beside, side).rate,
          carriedAt(key, second, side).rate,
        ),
        1 / beside,
      );
    }
    const turning: IAutoMovieVector3 = frame.enter(readInnerRate(stretch.source.inner, second, side));
    const carried: readonly IMassBurden[] = burdens(second, side, centre);
    const pressure = readPressure(stretch, second, side, centre, carried, frame);
    const outline = (habit: boolean) => outlineMassRegion(
      stretch, second, side, centre, change, turning, carried, habit, world, undefined, pressure,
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
  function aim(last: number, key: number): IAutoMovieVector3 {
    if (base) return carriedBefore(key);
    const way: IAutoMovieVector3 | null = leadAt(key);
    if (way) return aimLeant(way, last, key);
    const anchor: number = anchors[key]!;
    const before: number = anchor > count ? standing : anchor === key ? last : origin;
    const carried: IAutoMovieVector3 = carriedAt(before, seconds[before]!, "right").place;
    const own: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(goes[before]!, carried);
    const shifted: IAutoMovieVector3 = AutoMovieGeometryVector3.add(own, carriedBefore(key));
    if (anchor > count || anchor === key) return shifted;
    let [place, beside]: [IAutoMovieVector3, IAutoMovieVector3] = [
      AutoMovieGeometryVector3.add(own, carriedBefore(anchor)),
      carriedBefore(anchor),
    ];
    place =
      anchor === count && end ? only(end.place) : meetLeads(anchor, pull(anchor, place));
    // What joins on the way moves the common centre, so its place is followed back.
    for (let one: number = joins[anchor]!; one > before; one = joins[one]!) {
      const joined: IMassStretch | null = entered[one]!;
      if (!joined?.joins.length) continue;
      const here: IAutoMovieVector3 = carriedBefore(one);
      place = AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.subtract(place, beside), here);
      const zero: IAutoMovieVector3 = only(
        joinMass(joined, { place: NONE, rate: NONE }, frame).place,
      );
      const kept: number = 1 -
        joined.joins.reduce((sum, { mass }) => sum + mass, 0) / joined.source.mass;
      if (kept > 0) place = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(place, zero), 1 / kept);
      beside = here;
    }
    const share: number = (seconds[key]! -
      seconds[before]!) /
      (seconds[anchor]! -
      seconds[before]!);
    return AutoMovieGeometryVector3.addScaled(
      shifted,
      AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.subtract(place, beside), own),
      share,
    );
  }

  /** Go over a key, with what joins and pushes there. */
  function enter(key: number): void {
    const stretch: IMassStretch | null = entered[key]!;
    const rate: IAutoMovieVector3 | null = arrives[key]!;
    const jump = (side: AutoMovieCompilerSide): IAutoMovieVector3 => only(
      readMassBase(base!, frame, seconds[key]!, side).place,
    );
    goes[key] = base && key < count
      ? AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.subtract(comes[key]!, jump("left")), jump("right"))
      : stretch?.joins.length
        ? only(joinMass(stretch, { place: comes[key]!, rate: NONE }, frame).place)
        : comes[key]!;
    leaves[key] = rate && leaveWith(key, rate);
  }

  /** The rate behind a key, from the one before it. What contacts at the root settle takes up all that a push or a fall brings there. */
  function leaveWith(key: number, rate: IAutoMovieVector3): IAutoMovieVector3 {
    const pushed: IAutoMovieVector3 = AutoMovieGeometryVector3.add(rate, kicks[key]!);
    return setsIn(key)
      ? followLeads(key, "right", { place: goes[key]!, rate: pushed }).rate
      : pushed;
  }

  /** The movement by known forces from one key to another, behind the first one. */
  function driveFrom(
    key: number,
    spans: readonly (readonly IDriveSpan[])[],
    rate: IAutoMovieVector3,
    pushed: boolean = true,
  ): readonly IDrive[] {
    const last: number = key + spans.length;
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
          rate: AutoMovieGeometryVector3.add(only(joined.rate), pushed && own < last ? kicks[own]! : NONE),
        };
      }
      const states: (IMassPoint & { readonly second: number })[] = [];
      const begun: IMassPoint = point;
      if (own < last)
        for (const { second, advance } of spans[own - key]!) {
          states.push({ ...point, second });
          point = advance(point);
        }
      run.push({ key: own, comes: before, goes: begun, states });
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
      ? stepMassDrive(stretch, state.second, second, stretch.law === "swings" ? dropOf(stretch) : 0, !level, world)(
          state,
        )
      : state;
  }

  /** How far the mass hangs below its contacts. */
  function dropOf({ source: { contacts } }: IMassStretch): number {
    return meanHeight(contacts.flatMap(({ at: { corners } }) => corners)) -
      start.place.y;
  }

  /** The seconds from a key on at which the forces of a drive begin a new piece. */
  function listKnots(key: number, drop: number): readonly number[] {
    const stretch: IMassStretch = stretches[inside[key]!]!;
    const { law, source: { applied, contacts } } = stretch;
    const [begin, finish]: readonly [number, number] = [
      seconds[key]!,
      seconds[key + 1]!,
    ];
    if (law === "free" && applied.length === 0) return [begin];
    const curves = [
      ...applied.map(({ force }) => force),
      ...(law === "slides" || law === "rolls" ? contacts : []).flatMap(
        ({ slides = [], passes, moves }) => [
          ...slides.map(({ against }) => against),
          ...(passes ? [passes.along, passes.least, passes.most] : []),
          moves?.attitude ?? null,
        ],
      ),
    ].flatMap((curve) => (curve ? listCurveKnots(curve, begin, finish) : []));
    const swings = law === "swings"
      ? listSwingKnots(
          begin,
          finish,
          (2 * Math.PI) / (SWING * Math.sqrt(fall / drop)),
          world,
        )
      : [];
    return sortSeconds(
      [
        begin,
        ...curves.filter((second) => begin < second && second < finish),
        ...swings,
      ],
      0,
    );
  }

  /** Find how a run by known forces goes, from its first speed. */
  function findRun(key: number, last: number): readonly IDrive[] {
    // Every starting speed sees the same knots and forces. This table dies
    // with the run, before another run or a change of height can use it.
    const spans: IDriveSpan[][] = [];
    let free: boolean = true;
    for (let own: number = key; own < last; ++own) {
      const stretch: IMassStretch = stretches[inside[own]!]!;
      free &&=
        stretch.law === "free" && (own === key ||
        !entered[own]?.joins.length);
      const drop: number = stretch.law === "swings" ? dropOf(stretch) : 0;
      const knots = listKnots(own, drop);
      spans.push(
        knots.map((second, index) => ({
          second,
          advance: stepMassDrive(
            stretch,
            second,
            index + 1 < knots.length ? knots[index + 1]! : seconds[own + 1]!,
            drop,
            !level,
            world,
          ),
        })),
      );
    }
    const known: IAutoMovieVector3 | null = leaves[key]!;
    if (known) return driveFrom(key, spans, known);
    const onward: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
      AutoMovieGeometryVector3.add(slopeOver(key - 1), carriedAt(key - 1, seconds[key]!, "left").rate),
      kicks[key]!,
    );
    const led: boolean = anchors[last]! <= count;
    if (!led) {
      // The end of playback is not a landing. Only a flight with a receiving
      // support or an airborne goal needs a departure speed solved here.
      let flies: boolean = true;
      let released: boolean = last === count;
      for (let own: number = key; own < last && flies; ++own) {
        flies = lawOf(own) === "free";
        released &&= wanted[own + 1]!.length === 0;
      }
      if (!flies || released) return driveFrom(key, spans, onward);
    }

    const still: readonly IDrive[] = driveFrom(key, spans, NONE);
    const axes: readonly IAutoMovieVector3[] = level ? [Y] : [X, Z];
    // In free flight additive impulses leave the derivative of place
    // with respect to departure speed equal to the elapsed time.
    const moved = free ? null : axes.map((axis) => driveFrom(key, spans, axis));
    const solve = (target: IAutoMovieVector3, own: number): IAutoMovieVector3 | null => solveMassRate(
      target,
      still[own - key]!.comes.place,
      axes.map((axis, index) => [
        axis,
        moved
          ? AutoMovieGeometryVector3.subtract(
              moved[index]![own - key]!.comes.place,
              still[own - key]!.comes.place,
            )
          : AutoMovieGeometryVector3.scale(axis, seconds[own]! - seconds[key]!),
      ]),
      seconds[own]! - seconds[key]!,
    );
    let place: IAutoMovieVector3 = aim(key, last);
    if (!led) {
      const pushed: IAutoMovieVector3 = driveFrom(key, spans, kicks[key]!)[last -
        key]!.comes.place;
      const alone: IAutoMovieVector3 = driveFrom(key, spans, NONE, false)[last -
        key]!.comes.place;
      place = AutoMovieGeometryVector3.add(place, AutoMovieGeometryVector3.subtract(pushed, alone));
    }
    const land = (at: IAutoMovieVector3): IAutoMovieVector3 => (last === count && end
      ? only(end.place)
      : meetLeads(last, settle(last, at)));
    place = land(place);
    let rate: IAutoMovieVector3 = solve(place, last) ?? onward;
    let run: readonly IDrive[] = driveFrom(key, spans, rate);
    // Places that are wanted on the way are met in turn, the strongest last, and then the landing.
    const inner: readonly number[] = run.slice(1, -1)
      .map(({ key: own }) => own)
      .filter((own) => wanted[own]!.length > 0)
      .sort((a, b) => rankOf(b) - rankOf(a));
    let turned: boolean = false;
    for (const own of inner) {
      const at: IAutoMovieVector3 = run[own - key]!.comes.place;
      const target: IAutoMovieVector3 = pull(own, at);
      const next: IAutoMovieVector3 | null = AutoMovieGeometryVector3.distance(target, at) > close
        ? solve(target, own)
        : null;
      if (!next) continue;
      [rate, turned] = [next, true];
      run = driveFrom(key, spans, rate);
    }
    if (!turned) return run;
    const at: IAutoMovieVector3 = run[last - key]!.comes.place;
    const landed: IAutoMovieVector3 = land(at);
    const next: IAutoMovieVector3 | null = AutoMovieGeometryVector3.distance(landed, at) > close
      ? solve(landed, last)
      : null;
    return next ? driveFrom(key, spans, next) : run;
  }

  /** The mean speed between a key and the next one, beside what carries the mass. */
  function slopeOver(key: number): IAutoMovieVector3 {
    const next: number = key + 1;
    return AutoMovieGeometryVector3.scale(
      AutoMovieGeometryVector3.subtract(
        AutoMovieGeometryVector3.subtract(comes[next]!, carriedAt(key, seconds[next]!, "left").place),
        AutoMovieGeometryVector3.subtract(goes[key]!, carriedAt(key, seconds[key]!, "right").place),
      ),
      1 / (seconds[next]! - seconds[key]!),
    );
  }

  function rankOf(key: number): number {
    return Math.min(...wanted[key]!.map(({ rank }) => rank));
  }

  /** Join the keys of a run that is led by them with cubics. */
  function joinKeys(first: number, last: number): readonly IPiece[] {
    // Beside what carries the mass and what joins, the keys lie on one smooth way.
    const own: { readonly second: number; readonly place: IAutoMovieVector3; readonly passes?: boolean }[] = [
      { second: seconds[first]!, place: NONE },
    ];
    const lifts: IAutoMovieVector3[] = [];
    for (let key: number = first; key < last; ++key) {
      const place: IAutoMovieVector3 = own[own.length - 1]!.place;
      const begun: IAutoMovieVector3 = carriedAt(key, seconds[key]!, "right").place;
      const ended: IAutoMovieVector3 = carriedAt(key, seconds[key + 1]!, "left").place;
      lifts.push(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.subtract(goes[key]!, begun), place));
      own.push({
        second: seconds[key + 1]!,
        // The mass balances on both sides of such a key, or nothing bounds its height there, and nothing leads it aside.
        passes: (level ? unbound[key + 1] : Boolean(leanOf(key) && leanOf(key + 1))) && !isAnchor(key + 1) && !entered[key + 1]?.joins.length,
        place: AutoMovieGeometryVector3.add(
          place,
          AutoMovieGeometryVector3.subtract(
            AutoMovieGeometryVector3.subtract(comes[key + 1]!, ended),
            AutoMovieGeometryVector3.subtract(goes[key]!, begun),
          ),
        ),
      });
    }
    if (level && !base && last - first >= 2)
      easePinnedHeights({ own, first, inside, stretches, level, frame, goes, comes, fallOver });
    const [ahead, ends]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      carriedAt(first, seconds[first]!, "right").rate,
      carriedAt(last - 1, seconds[last]!, "left").rate,
    ];
    if (!arrives[last] && last < count) {
      // What makes the speed jump comes to the one that the mass had just before. A contact at the root is met with its own.
      const [one, two] = own.slice(-2);
      const rate: IAutoMovieVector3 = AutoMovieGeometryVector3.add(
        ends,
        AutoMovieGeometryVector3.scale(
          AutoMovieGeometryVector3.subtract(two!.place, one!.place),
          1 / (two!.second - one!.second),
        ),
      );
      arrives[last] =
        setsIn(last) ? followLeads(last, "right", { place: comes[last]!, rate }).rate : rate;
      leaves[last] = leaveWith(last, arrives[last]!);
    }
    const eased = easeMassKeys(
      own,
      leaves[first] ? AutoMovieGeometryVector3.subtract(leaves[first]!, ahead) : null,
      arrives[last] ? AutoMovieGeometryVector3.subtract(arrives[last]!, ends) : null,
      (rate, node, sign) => timeOf(sign > 0 ? first : last - 1, rate, node.second, AutoMovieGeometryVector3.add(node.place, liftAt(node.second, sign)), sign),
      (second, node, rate, sign, chord) => {
        const key: number = keyAt(second);
        if (
          level && sign > 0 && sinkTime(first, node.second, rate.y, node.place.y + liftAt(node.second, sign).y) !== null
        )
          return AutoMovieGeometryVector3.addScaled(node.place, rate, (second - node.second) / 3);
        // A lean already carries the mass through the change of supports. Ease
        // only its offset here, without leaving a second turn just before the change.
        if (level || leanOf(key)) return chord;
        const lift: IAutoMovieVector3 = AutoMovieGeometryVector3.add(lifts[key - first]!, carriedAt(key, second, "right").place);
        const place: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.add(node.place, lift), rate, (sign * Math.abs(second - node.second)) / 3);
        const found = regionsAt(key, second, "right", { ...place, y: guessHeight(second) }, true);
        const { x, z } = clampMassPlace(place, found ? [found] : [], "wished", close);
        return AutoMovieGeometryVector3.subtract({ x, y: 0, z }, lift);
      },
      // A mass that comes down and leaves again sinks once, as far as its chains allow, and never faster than it may fall.
      (from, to) => {
        const [comes, goes]: readonly [number, number] = [from.rate.y, to.rate.y];
        if (!level || comes >= 0 || goes <= 0) return false;
        const [length, numbers]: readonly [number, Float64Array] = [to.second - from.second, new Float64Array(4)];
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(numbers, 0, length, from.place.y, comes, to.place.y, goes);
        const [begun, ended]: readonly number[] = [0, length].map((u) => AutoMovieGeometryCubicPieceOperations.cubicAcceleration(numbers, 0, u));
        if (Math.min(begun!, ended!) < -fall * (1 - BORNE)) return false;
        const lowest: number = -comes / (numbers[2]! + Math.sqrt(numbers[2]! * numbers[2]! - 3 * numbers[3]! * comes));
        const second: number = from.second + lowest;
        const key: number = keyAt(second);
        const there: IAutoMovieVector3 = level.read(second, "right").place;
        const y: number = AutoMovieGeometryCubicPieceOperations.cubicValue(numbers, 0, lowest) + lifts[key - first]!.y + carriedAt(key, second, "right").place.y;
        return y >= Math.max(
          heightsAt(inside[key]!, second, "right", there)?.[0] ?? -Infinity,
          foldedHeight(stretches[inside[key]!]!.source.reaches, second, "right", there, frame),
        );
      },
      level !== null && !base,
    );
    // No cubic lets the mass fall away from its contacts where the way fits without that. It is braked no harder than a landing.
    const hardest: number = (2 * fall * (1 - BORNE)) / HARD;
    const brokenKeys = !level || base || fall <= 0 ? eased : eased.flatMap((key, index) => {
      const before = eased[index - 1];
      if (!before) return [key];
      const most: number = greatestFall(keyAt((before.second + key.second) / 2));
      const broken = most < Infinity ? breakFall(before, key, most, hardest) : null;
      return broken && broken.second - before.second > near && key.second - broken.second > near
        ? [broken, key]
        : [key];
    });
    // Where no single-piece interior split (`breakFall`) can satisfy `a(t) >= -most`
    // (for example, when `Delta y < v_0 h - most * h^2 / 2` across a short closing span),
    // enforce one-sided unilateral vertical acceleration across adjacent spans (#8517).
    const keys = !level || base || fall <= 0
      ? brokenKeys
      : boundUnilateralFall(
          brokenKeys,
          (spanIndex) =>
            greatestFall(
              keyAt((brokenKeys[spanIndex]!.second + brokenKeys[spanIndex + 1]!.second) / 2),
            ),
          {
            pinStart: leaves[first] !== null,
            pinEnd: arrives[last] !== null,
          },
        );
    return keys.slice(1).map((key, index): IPiece => {
      const before = keys[index]!;
      const length: number = key.second - before.second;
      const numbers: Float64Array = new Float64Array(12);
      for (const [axis, name] of (["x", "y", "z"] as const).entries())
        AutoMovieGeometryCubicPieceOperations.writeCubicPiece(numbers, 4 * axis, length, before.place[name], before.rate[name], key.place[name], key.rate[name]);
      const number: number = keyAt((before.second + key.second) / 2);
      const lift: IAutoMovieVector3 = lifts[number - first]!;
      return {
        from: before.second,
        to: key.second,
        read: (second, side, bearer) => {
          const u: number = second - before.second;
          const { place, rate }: IMassPoint = carriedAt(number, second, side, bearer);
          const readBy = (law: typeof AutoMovieGeometryCubicPieceOperations.cubicValue): IAutoMovieVector3 => ({
            x: law(numbers, 0, u),
            y: law(numbers, 4, u),
            z: law(numbers, 8, u),
          });
          return {
            place: AutoMovieGeometryVector3.add(AutoMovieGeometryVector3.add(readBy(AutoMovieGeometryCubicPieceOperations.cubicValue), lift), place),
            rate: AutoMovieGeometryVector3.add(readBy(AutoMovieGeometryCubicPieceOperations.cubicRate), rate),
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
    function liftAt(second: number, sign: 1 | -1): IAutoMovieVector3 {
      const key: number = sign > 0 ? first : last - 1;
      return AutoMovieGeometryVector3.add(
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
    key: number,
    rate: IAutoMovieVector3,
    second: number,
    place: IAutoMovieVector3,
    sign: 1 | -1,
  ): number {
    if (fall <= 0) return Infinity;
    const { contacts } = stretches[inside[key]!]!.source;
    if (!level) {
      const ground: number = contacts.length
        ? meanHeight(contacts.flatMap(({ at: { corners } }) => corners))
        : 0;
      const height: number = Math.abs(guessHeight(second) - ground);
      return 3 * Math.sqrt(height / fall);
    }
    const landed: number | null = sign > 0
      ? sinkTime(key, second, rate.y, place.y)
      : null;
    if (landed !== null) return landed;
    const time: number = easeTime(rate.y);
    const side: AutoMovieCompilerSide = sign > 0 ? "right" : "left";
    const heights = heightsAt(
      inside[key]!,
      second,
      side,
      level.read(second, side).place,
    );
    if (!heights) return time;
    const room: number = rate.y * sign < 0
      ? place.y - heights[0]
      : heights[1] - place.y;
    return Math.min(
      time,
      Math.max(HARD * time, room / (DIP * Math.abs(rate.y))),
    );
  }

  /** Seconds of a cubic from a rate `r` back to its height, which presses `2 r / T` less than the weight at its end. */
  function easeTime(rate: number): number {
    return (2 * Math.abs(rate)) / (fall * (1 - BORNE));
  }

  /**
   * Seconds in which a mass that comes down is stopped where its chains fold no farther, or `null` where
   * they leave it the room to come back in one cubic.
   *
   * To come back out of too little room it would have to be thrown up, and its contacts would bear nothing
   * then. So it stays where it is stopped. A cubic that loses the rate `r` and goes down by `h` does so in
   * `3 h / r`. It presses with `2 r^2 / (3 h)` over the weight at first and with the weight at its end.
   * Half of the least time of one that comes back loads the contacts as hard as that does.
   *
   * @param rate The upright rate beside what carries the mass.
   */
  function sinkTime(
    key: number,
    second: number,
    rate: number,
    height: number,
  ): number | null {
    if (!level || base || fall <= 0 || rate >= 0) return null;
    const { place }: IMassPoint = level.read(second, "right");
    const room: number = height -
      foldedHeight(stretches[inside[key]!]!.source.reaches, second, "right", place, frame);
    const time: number = easeTime(rate);
    return room < DIP * -rate * time
      ? Math.max((HARD * time) / 2, (3 * room) / -rate)
      : null;
  }

  function meanHeight(places: readonly IAutoMovieVector3[]): number {
    return places.reduce((sum, place) => sum + frame.enter(place).y, 0) /
      places.length;
  }
}

/** Parts of a whole swing between two knots. The cubic between them errs by a thousandth of it. */
const SWING: number = 8;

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
  readonly read: IMassTrack["read"];
}

/** A step whose forces are the same for all departure speeds of a run. */
interface IDriveSpan {
  readonly second: number;
  readonly advance: (point: IMassPoint) => IMassPoint;
}
