import {
  AutoMovieGeometryCubicPieceOperations,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryVector3,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3,
} from "@automovie/interface";

import { BORNE } from "./BORNE";
import type { IBearingQuestion } from "./IBearingQuestion";
import type { ILevelRegion } from "./ILevelRegion";
import type { ILevelSide } from "./ILevelSide";
import type { ILoadAsk } from "./ILoadAsk";
import type { IMassBurden } from "./IMassBurden";
import type { IMassCourse } from "./IMassCourse";
import type { IMassLean } from "./IMassLean";
import type { IMassLed } from "./IMassLed";
import type { IMassPoint } from "./IMassPoint";
import type { IMassStretch } from "./IMassStretch";
import type { IMassTrack } from "./IMassTrack";
import type { IMassWant } from "./IMassWant";
import type { IMassWorld } from "./IMassWorld";
import { clampMassPlace } from "./clampMassPlace";
import { followMassLeads } from "./followMassLeads";
import { joinMass } from "./joinMass";
import { listCurveKnots } from "./listCurveKnots";
import { listPressureCuts } from "./listPressureCuts";
import type { measureMassSupport } from "./measureMassSupport";
import { measureRegionReserve } from "./measureRegionReserve";
import { nearestOf } from "./nearestOf";
import { outlineMassRegion } from "./outlineMassRegion";
import { LIFT_REFINEMENTS } from "./LIFT_REFINEMENTS";
import { prepareGroundLift } from "./prepareGroundLift";
import { prepareRoundSupport } from "./prepareRoundSupport";
import { prepareShiftLoads } from "./prepareShiftLoads";
import { pullMassPlace } from "./pullMassPlace";
import { readInnerRate } from "./readInnerRate";
import { readMassLeads } from "./readMassLeads";
import { readMassWay } from "./readMassWay";
import { readPressure } from "./readPressure";
import { sameSupportContacts } from "./sameSupportContacts";
import { settledMassLean } from "./settledMassLean";
import { solveLeanGains } from "./solveLeanGains";
import { solveMassLean } from "./solveMassLean";
import { sortSeconds } from "./sortSeconds";

const NONE: IAutoMovieVector3 = { x: 0, y: 0, z: 0 };

/** Part of a pendulum's time over which the force that lifts a mass counts as even. */
const FINE: number = 0.25;

/** Target maximum half-range relative variation in effective vertical acceleration across one lift piece. */
const LIFT_CHANGE: number = 0.25;

/** Cap on lift-variation subdivisions per rising knot span. */
const MAX_LIFT_PARTS: number = 8;

/** Minimum positive share of gravity for a local unloading piece's pendulum speed so `1 + change` stays centered near zero. */
const LIFT_FLOOR: number = 0.01;

/** Part of a pendulum's time between two knots at most, so that nobody misses where the way bends. */
const COARSE: number = 0.5;

/** Part of the tolerance by which the load that is read from the cubics between two knots errs. */
const READ: number = 0.25;

/** Times of a pendulum in which a mass gets to where its next supports ask for it. */
const TAKEN: number = 3;

/** Times of a pendulum for which the load is aimed at the begin of a run. What comes later moves the begin by less than `exp(-6)` of itself. */
const AHEAD: number = 6;

/** Times of a pendulum over which a load is felt. Farther off the mass moves by less than `exp(-12)` of it. */
const FELT: number = 12;

/** Part of its way by which a node moves the mass somewhere, below which it is left out there. */
const FAINT: number = 1e-6;

/** Times of a pendulum between two nodes of a load that is aimed. */
const STEP: number = 0.5;

/** What a miss of the first speed and of a wished place cost, beside a load that moves as far. Both are met wherever the supports allow it. */
const [BEGUN, MET]: readonly [number, number] = [1e8, 1e6];

/** Part of a direction by which two still count as one. */
const SAME: number = 1e-6;

/** The two level axes, and all three of them. */
const LEVEL: readonly IAutoMovieVector3[] = [
  { x: 1, y: 0, z: 0 },
  { x: 0, y: 0, z: 1 },
];

/**
 * Lead a mass over its supports so that the load stays where the supports are.
 *
 * At each change of contacts the load is inside both supports, by a share of them, and as near as
 * that allows to where the mass goes evenly between the places that are wanted. Between two changes
 * it goes straight. Where two supports that follow each other have no place in common the load
 * steps from one to the other. What the limbs turn against each other is added to it. The mass over that load
 * is the closed form of an upside-down pendulum. So a walk goes on over its feet, where a mass over
 * the middle of each foot would stop on it.
 *
 * As far as the supports allow, the load gives the mass the speed that it has at the begin, and brings it
 * to each place where it is wanted.
 *
 * It holds where all supports of a stretch stay at rest or lift together, push upward and lie below the mass. The
 * pendulum stands on their mean height. Where they lie apart in height by `d` under a mass at a
 * height `h` over that mean, a load at one of them asks for a lean that is another one by `d / 2h`
 * of itself. This is always less than the whole lean, which a way without one would miss.
 * A flight between two such stretches belongs to them. Anything else is led by keys. A stretch in which a
 * contact without a joint to the root settles the whole level way ends the lean before it at its own place
 * and speed, and begins the one behind it there.
 *
 * What lifts the mass or lets it down presses more or less on its supports, and so moves it more or less
 * aside over the same load.
 *
 * @param burdens What other groups lay on this one, for a place of its centre.
 * @param rising Its height, or `null` where that changes evenly.
 * @param pressure Contact force cuts shared across the preview, correction and writing passes.
 * @param preparedLeads Contact directions and readers prepared once for both pressure fits.
 * @param preparedTurns Angular momentum knots shared with the recorder and a second pressure fit.
 * @returns For each stretch its way, or `null` where keys lead.
 */
export function leanMass(
  { stretches, start, end, wants }: IMassCourse,
  world: IMassWorld,
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: IAutoMovieVector3,
  ) => readonly IMassBurden[],
  rising: IMassTrack | null = null,
  pressure: readonly ReturnType<typeof listPressureCuts>[] = stretches.map((stretch) => listPressureCuts(stretch, world.near)),
  preparedLeads?: readonly (readonly IMassLed[])[],
  preparedTurns?: readonly (readonly number[])[],
): readonly (IMassLean | null)[] {
  const { frame, fall, close, near } = world;
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const last: IAutoMovieVector3 = (end ?? start).place;
  const heightAt = (second: number): number =>
    start.place.y + ((second - from) / (to - from)) * (last.y - start.place.y);
  const level = ({ x, z }: IAutoMovieVector3): IAutoMovieVector3 => ({ x, y: 0, z });

  const found: (IMassLean | null)[] = stretches.map(() => null);
  if (fall <= 0) return found;
  const leads = preparedLeads ?? stretches.map((one) => readMassLeads(one, frame));
  /** Whether contacts without a joint to the root settle the whole level way of a stretch. */
  const pins: readonly boolean[] = leads.map((own) =>
    own.some((one) => one.level.length > 1),
  );
  // Heights over the ground, or 0 where a stretch is not led here.
  const platforms: NonNullable<ReturnType<typeof prepareGroundLift>>[] = [];
  const heights: readonly number[] = stretches.map(readHeight);
  if (!heights.some((height) => height > 0)) return found;
  const bySecond = new Map<number, IMassWant[]>();
  const closing: IMassWant[] = [];
  const lines: readonly (readonly [second: number, place: IAutoMovieVector3])[] = listLines();
  /** Supports under the way itself, by stretch, side and second. Each is asked for by its clamp and by its checks. */
  const outlined: Map<string, Region | null> = new Map();
  /** Request-scoped load shifter reusing prepared quadratic solvers across passes in this lean. */
  let shift: ReturnType<typeof prepareShiftLoads> | undefined;
  // The contact geometry can stay fixed while pressure and torque change.
  // Compare after rotation and ray expansion, including all force limits.
  type Round = {
    readonly contacts: IBearingQuestion["contacts"];
    readonly tolerance: number;
    readonly read: ReturnType<typeof prepareRoundSupport.sides>;
  };
  let lastRound: Round | undefined;
  let displaced: Round | undefined;
  const round: measureMassSupport.IRoundSides = {
    read(question: IBearingQuestion) {
      const { contacts } = question;
      if (lastRound && sameSupportContacts(lastRound.contacts, contacts))
        return lastRound.read(question);
      // The preferred footprint can alternate with the whole support.
      const tolerance = world.tolerance;
      const next: Round = displaced && typeof tolerance === "number" &&
        Object.is(displaced.tolerance, tolerance) && sameSupportContacts(displaced.contacts, contacts)
        ? displaced
        : { contacts, tolerance, read: prepareRoundSupport.sides(contacts, tolerance) };
      displaced = lastRound;
      lastRound = next;
      return next.read(question);
    },
  };
  // A new pressure partition changes neither the vertical track nor the
  // angular momentum curve. Reuse only their original, unmerged cuts.
  const speeds: number[] = [];
  let orderedRise: readonly number[] | undefined;
  let nextRise = 0;
  // Pressure corrections move the level way only. Read the fixed height
  // and speed once per side, even when a new partition splits an interval.
  type Rise = { readonly height: number; readonly rate: number };
  const samples = rising ? {
    left: new Map<number | "-0", Rise>(),
    right: new Map<number | "-0", Rise>(),
  } : null;
  function readRise(second: number, side: AutoMovieCompilerSide): Rise {
    const values = samples![side];
    const key = Object.is(second, -0) ? "-0" : second;
    const known = values.get(key);
    if (known) return known;
    const point = rising!.read(second, side);
    const sample = { height: point.place.y, rate: point.rate.y };
    values.set(key, sample);
    return sample;
  }
  const liftCuts: (readonly number[])[] = [];
  const liftKnots: (readonly number[])[] = [];
  const turns: (readonly number[])[] = preparedTurns?.slice() ?? [];
  // A support can change its pressure limits without acquiring another
  // relation. Keep the native load and moving patch clocks in that case.
  const pressureCuts = pressure.map((one, index) => heights[index] && one ? one.active : null);
  const sharedCuts = pressureCuts.map((cuts) => cuts?.length ? new Set(cuts) : null);
  let run: number = 0;
  for (let first: number = 0; first < stretches.length; ++first) {
    if (!heights[first]) continue;
    let after: number = first + 1;
    for (let next: number = after; next < stretches.length; ++next) {
      if (heights[next]) after = next + 1;
      else if (stretches[next]!.law !== "free") break;
    }
    leadRun(first, after, run++);
    samples?.left.clear();
    samples?.right.clear();
    first = after - 1;
  }
  return found;

  function readHeight(
    { law, begin, end: until, holders, source: { contacts } }: IMassStretch,
    index: number,
  ): number {
    if (law !== "borne" || holders.length || !contacts.length || pins[index])
      return 0;
    const grounds: number[] = [];
    for (const { at: { normal, corners, pull }, moves } of contacts) {
      if (moves && !platforms[index]) {
        const lift = prepareGroundLift(stretches[index]!, frame);
        if (!lift) return 0;
        platforms[index] = lift;
      }
      if (!normal || frame.enter(normal).y <= 0 || pull === Infinity)
        return 0;
      grounds.push(...corners.map((corner) => frame.enter(corner).y));
    }
    const top: number = heightAt((begin + until) / 2);
    return Math.max(...grounds) + (platforms[index]?.highest ?? 0) < top
      ? top - grounds.reduce((sum, one) => sum + one, 0) / grounds.length
      : 0;
  }

  /** Where contacts that settle the whole level way have the mass, and how fast. */
  function pinAt(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): IMassPoint {
    const own: readonly IMassLed[] = leads[index]!;
    return followMassLeads(
      own,
      { place: NONE, rate: NONE },
      own.map(({ read }) => read(second, side)),
      null,
    );
  }

  /** What is known of the mass where a run begins, or `null`. */
  function beginOf(first: number): IMassPoint | null {
    if (first === 0) return start;
    if (!pins[first - 1]) return null;
    const stretch: IMassStretch = stretches[first]!;
    const point: IMassPoint = pinAt(first - 1, stretch.begin, "left");
    return stretch.joins.length ? joinMass(stretch, point, frame) : point;
  }

  /** What is asked of the mass where a run ends, or `null`. What joins there moves the common centre, so its place says nothing before. */
  function stopOf(after: number): IMassPoint | null {
    if (after === stretches.length) return end;
    return pins[after] && !stretches[after]!.joins.length
      ? pinAt(after, stretches[after]!.begin, "right")
      : null;
  }

  /** The places that are wanted, in order of time, from the begin on. */
  function listLines(): readonly (readonly [number, IAutoMovieVector3])[] {
    const pinned: readonly (readonly [number, IAutoMovieVector3])[] = stretches.flatMap(
      ({ begin, end: until, joins }, index) => (pins[index]
        ? [
            ...(index > 0 && !joins.length ? [[begin, level(pinAt(index, begin, "right").place)] as const] : []),
            [until, level(pinAt(index, until, "left").place)] as const,
          ]
        : []),
    );
    const found: (readonly [number, IAutoMovieVector3])[] = [[from, level(start.place)]];
    const times: number[] = new Array(wants.length);
    // Preserve declaration order among wishes at exactly the same instant.
    for (let i: number = 0; i < wants.length; ++i) {
      const wish = wants[i]!;
      const second: number = wish.second;
      times[i] = second;
      if (!end && second === to) closing.push(wish);
      const list = bySecond.get(second);
      if (list) list.push(wish);
      else bySecond.set(second, [wish]);
    }
    const seconds = sortSeconds([...times, ...pinned.map(([one]) => one)], 0);
    let first = 0;
    for (const second of seconds) {
      if (end && second >= to) break;
      while (first < pinned.length && pinned[first]![0] < second) ++first;
      const candidate = pinned[first];
      const pin = candidate?.[0] === second ? candidate : undefined;
      const own = pin ? [] : (bySecond.get(second) ?? []).filter((one) =>
        one.transferLimits?.length || one.along.some(({ direction: { x, z } }) => x || z),
      );
      const before: IAutoMovieVector3 = found[found.length - 1]![1];
      if (pin) found.push([second, pin[1]]);
      else if (own.length)
        found.push([second, level(pullMassPlace({ ...before, y: heightAt(second) }, own))]);
    }
    if (end) found.push([to, level(last)]);
    return found;
  }

  /** Where the mass would be if it went evenly between those places. */
  function lineAt(second: number): IAutoMovieVector3 {
    const next = firstNode(lines, second);
    if (next === lines.length) return lines[lines.length - 1]![1];
    const [until, place] = lines[next]!;
    const [since, before] = lines[Math.max(0, next - 1)]!;
    return until > since
      ? AutoMovieGeometryVector3.addScaled(
          before,
          AutoMovieGeometryVector3.subtract(place, before),
          (second - since) / (until - since),
        )
      : place;
  }

  function leadRun(first: number, after: number, number: number): void {
    const own: readonly number[] = Array.from(
      { length: after - first },
      (_, index) => first + index,
    );
    const laid: ILoads = placeLoads(own);
    const initial: IWay = followLoads(own, laid).way;
    // Pressure can jump when the set of contacts changes. Keep the smoother
    // path if it already meets the ranges on both sides of every transfer.
    const transfers: ITransfers = { ranges: new Map(), refine: new Set(), split: new Set() };
    for (const index of own) {
      if (!heights[index]) continue;
      const here = stretches[index]!;
      // The same relations can transfer pressure at a load, push or
      // footprint cut. Check the very cuts used to place the pressure nodes.
      for (const second of pressureCuts[index] ?? []) consider(index, index, second);
      if (index + 1 < after && heights[index + 1] && !stretches[index + 1]!.joins.length)
        consider(index, index + 1, here.end);
    }

    function consider(index: number, following: number, second: number): void {
      const at = bySecond.get(second);
      if (!at) return;
      const ranges: ITransfer[] = [];
      const declared = at.some(({ along, transferLimits }) =>
        transferLimits?.length || along.some(({ within }) => within !== undefined));
      let height: number | undefined;
      const add = (direction: IAutoMovieVector3, least: number, most: number): void => {
        const horizontal = level(direction);
        const length = AutoMovieGeometryVector3.length(horizontal);
        if (length === 0) return;
        const offset = direction.y === 0 ? 0 :
          direction.y * (height ??= rising ? readRise(second, "left").height : heightAt(second));
        ranges.push({
          direction: AutoMovieGeometryVector3.scale(horizontal, 1 / length),
          least: (least - offset) / length,
          most: (most - offset) / length,
        });
      };
      for (const { along, transferLimits } of at) {
        for (const { direction, within, place } of along)
          if (within) add(direction, within.least, within.most);
          else if (!declared && index === following && at.length === 1)
            add(direction, place - world.tolerance, place + world.tolerance);
        if (transferLimits)
          for (const { direction, least, most } of transferLimits) add(direction, least, most);
      }
      if (!ranges.length) return;
      const contacts = stretches[index]!.source.contacts;
      const other = stretches[following]!.source.contacts;
      // Equal footprints can still carry a declared transfer between
      // pressure limits. Only an inferred range needs a change of outline.
      if (!declared &&
        (contacts === other || (contacts.length === other.length &&
          contacts.every(({ at }) => other.some((one) => one.at.relation === at.relation))))) {
        const left = regionOf(index, second, "left")?.whole.sides;
        const right = regionOf(following, second, "right")?.whole.sides;
        if (left && right && left.length === right.length && left.every(({ x, z, most }, i) =>
          right[i]!.x === x && right[i]!.z === z && right[i]!.most === most,
        )) return;
      }
      transfers.ranges.set(second, ranges);
      transfers.refine.add(index);
      if (following !== index) {
        // The forward and backward boundary conditions both see this
        // transfer. Resolve the departure from the cut as well as its approach.
        transfers.refine.add(following);
        transfers.split.add(index);
      }
    }
    // Evaluate the actual response, including all lift iterations. Windowed
    // coefficients predict a correction but cannot certify its result.
    const meets = (candidate: IWay): boolean => {
      const entry = beginOf(first);
      if (entry) {
        const pace = speedOf(first);
        const capture = AutoMovieGeometryVector3.addScaled(level(entry.place), level(entry.rate), 1 / pace);
        const outside = AutoMovieGeometryVector3.subtract(capture, place(first, stretches[first]!.begin, "right", capture, "wished"));
        const distance = AutoMovieGeometryVector3.length(outside);
        const miss = AutoMovieGeometryVector3.subtract(level(entry.rate), candidate[0]!.read(0).rate);
        const residual = distance <= close
          ? Math.max(Math.abs(miss.x), Math.abs(miss.z))
          : Math.abs(miss.x * outside.z - miss.z * outside.x) / distance;
        if (residual > pace * (world.tolerance / 100 + close)) return false;
      }
      for (const [second, ranges] of transfers.ranges) {
        const { place } = readMassWay(candidate, second, "left");
        for (const { direction, least, most } of ranges) {
          const at = AutoMovieGeometryVector3.dot(place, direction);
          if (at < least || at > most) return false;
        }
      }
      return true;
    };
    let aimed: ILoads = laid;
    let way: IWay = initial;
    let protectedRanges: boolean = false;
    if (transfers.ranges.size > 0) {
      protectedRanges = meets(initial);
      // An interval already met is not a demand to move to its midpoint.
      // Only an unmet entry, interval or independent wish needs a fit.
      const fitted = aimLoads(own, laid, initial, undefined, transfers);
      if (fitted) {
        const candidate: IWay = followLoads(own, fitted).way;
        if (meets(candidate)) {
          aimed = fitted;
          way = candidate;
          protectedRanges = true;
        }
      }
    }
    // If no constrained path was available, retain the nearest ordinary fit.
    if (!protectedRanges) {
      const fitted = aimLoads(own, laid, initial);
      if (fitted) {
        aimed = fitted;
        way = followLoads(own, fitted).way;
        protectedRanges = transfers.ranges.size > 0 && meets(way);
      }
    }
    // A required pressure correction takes precedence over a desired
    // location. The final curve and its missed distances remain observable.
    way = tightenTurning(own, aimed, way, protectedRanges ? transfers : undefined, meets);
    let cursor = 0;
    for (const index of own) {
      const begin = cursor;
      while (cursor < way.length && way[cursor]!.stretch === index) ++cursor;
      const mine = way.slice(begin, cursor);
      const { end: until } = stretches[index]!;
      const unsettled = mine.find((one) => one.unsettled)?.begin;
      const angular = turns[index]?.length ? new Set(turns[index]) : null;
      let unresolved: number | undefined;
      let remaining = 65536;
      found[index] = {
        run: number,
        ...(unsettled !== undefined && { unsettled }),
        // A bend of the load is a knot already, so the ones between are counted from there.
        seconds: mine.flatMap(({ begin, law, read, lift }, piece) => {
          const step = stepOf(law, read, lift);
          const over: number = mine[piece + 1]?.begin ?? until;
          const cuts = piece ? [begin] : [];
          const span = over - begin;
          if (span <= step) return cuts;
          // Read a very short turn on its original law. Only its recording
          // knots may coalesce, and only within the position allowance.
          const turn = angular && (angular.has(begin) || angular.has(over));
          if (turn && span <= world.fine && !sharedCuts[index]?.has(begin) &&
            !sharedCuts[index]?.has(over) && law.load) {
            const start = read(0);
            const fixed: IWay[number]["law"] = { ...law, load: [start.place, NONE, NONE] };
            if (settledMassLean(fixed, law, () => start, read, READ * world.tolerance))
              return cuts;
            unresolved ??= begin;
          }
          const requested = Math.ceil(span / step);
          // The rate-based writer can resolve a turn inside a retained
          // span even where position differences alone lose precision.
          const spacing = turn && span > world.fine ? world.near : world.fine;
          const available = Math.max(1, Math.ceil(span / spacing) - 1);
          const count = Math.min(requested, remaining + 1, available);
          // Keep every law boundary even if the clock or work budget cannot fit its interior.
          if (count < requested) unresolved ??= begin;
          if (count <= 1) return cuts;
          world.work?.debit("operations", count - 1);
          remaining -= count - 1;
          let previous = begin;
          for (let part = 1; part <= count; ++part) {
            const next = part === count ? over : begin + span * (part / count);
            if (next - previous <= spacing || next - previous > step) unresolved ??= begin;
            if (part < count && previous < next && next < over) cuts.push(next);
            previous = next;
          }
          return cuts;
        }),
        ...(unresolved !== undefined && { unresolved }),
        read: (second, side) => readMassWay(mine, second, side),
      };
    }
  }

  /**
   * Tighten load nodes where simultaneous horizontal acceleration and horizontal
   * limb pitching couple into yaw friction (`M_{p,y} = H'_y + (a_x H'_x + a_z H'_z) / (g + a_y)`),
   * chamfering polygon corners inward beyond what zero-acceleration `outlineAt` sees,
   * or where wide-stance horizontal acceleration exceeds the Coulomb friction cone
   * (`||a_horiz|| > mu * (g + a_y)`, #8517).
   * A static pressure region with no internal moment and open friction needs no checks.
   */
  function tightenTurning(
    own: readonly number[],
    initial: ILoads,
    way: IWay,
    transfers: ITransfers | undefined,
    meets: (candidate: IWay) => boolean,
  ): IWay {
    const maxFrictionOf = (index: number): number => {
      const contacts = stretches[index]!.source.contacts;
      if (contacts.length === 0) return Infinity;
      let highest: number = 0;
      for (const { at: { friction, pull } } of contacts) {
        if (pull === Infinity || friction === null) return Infinity;
        if (friction > highest) highest = friction;
      }
      return highest;
    };
    const frictions: readonly number[] = own.map((index) =>
      heights[index]! > 0 ? maxFrictionOf(index) : Infinity,
    );
    const active = own.filter((index, slot) =>
      heights[index]! > 0 &&
      (stretches[index]!.source.inner !== null || pressureCuts[index] || frictions[slot]! < Infinity),
    );
    if (!active.length) return way;
    const checksByStretch: (readonly number[])[] = [];
    // A flight couples the pressure before takeoff to the pressure after landing.
    // At release and impact the lift may vanish between two knots of the torque.
    const flies: boolean = own.some((index) => stretches[index]!.law === "free");
    let current: ILoads = initial;
    const extraSides = new Map<number, Map<number, ILevelSide[]>>();
    let checkStretches: Set<number> | null = null;
    let needsFrictionPass: boolean = false;
    let prevFrictionExcess: number = Infinity;
    for (let pass = 0; pass < 3; ++pass) {
      if (pass >= 2 && !needsFrictionPass) break;
      needsFrictionPass = false;
      let maxFrictionExcess: number = 0;
      let hadPolygonCorrection: boolean = false;
      let changed: boolean = false;
      const nextLoads: Map<number, readonly (readonly [number, IAutoMovieVector3])[]> = new Map(current);
      let cursor = 0;
      for (const index of active) {
        if (checkStretches && !checkStretches.has(index)) continue;
        while (cursor < way.length && way[cursor]!.stretch < index) ++cursor;
        const beginPiece = cursor;
        while (cursor < way.length && way[cursor]!.stretch === index) ++cursor;
        const maxFriction: number = frictions[index - own[0]!]!;
        const mine = way.slice(beginPiece, cursor);
        const stretch: IMassStretch = stretches[index]!;
        const { begin: sBegin, end: sEnd, source: { inner, mass } } = stretch;
        const nodes = current.get(index)!;
        const samples: { readonly second: number; readonly node: IAutoMovieVector3; readonly existing: boolean }[] = [];
        const vertical = liftKnots[index] ?? [];
        const changing = pressureCuts[index];
        const checks: readonly number[] = !inner && !changing
          ? vertical
          : flies
            ? mine.map(({ begin }) => begin)
            : (checksByStretch[index] ??= sortSeconds([
                ...(turns[index] ?? []), ...vertical, ...(changing ?? []),
              ], changing ? 0 : near));
        const spacing = changing ? 0 : near;
        let cut = 0;
        for (let i = 0; i < nodes.length; ++i) {
          const [t, p] = nodes[i]!;
          samples.push({ second: t, node: p, existing: true });
          if (i + 1 === nodes.length) continue;
          const [tNext, pNext] = nodes[i + 1]!;
          const mid = t + (tNext - t) / 2;
          let midpoint = pass === 0 && mid > t + spacing && tNext > mid + spacing;
          const insert = (second: number): void => {
            const node = AutoMovieGeometryVector3.addScaled(p, AutoMovieGeometryVector3.subtract(pNext, p), (second - t) / (tNext - t));
            samples.push({ second, node, existing: false });
          };
          while (cut < checks.length && checks[cut]! < tNext - spacing) {
            const second = checks[cut++]!;
            if (second <= t + spacing) continue;
            if (midpoint && mid < second - spacing) insert(mid);
            if (mid <= second + spacing) midpoint = false;
            insert(second);
          }
          if (midpoint) insert(mid);
        }
        let stretchChanged = false;
        const updated: (readonly [number, IAutoMovieVector3])[] = [];
        // partLoads preserves each inserted node's exact second. The two
        // sides share that node within a stretch, never across stretches.
        const constrain = (second: number, sides: readonly ILevelSide[]): void => {
          let extra = extraSides.get(index);
          if (!extra) extraSides.set(index, extra = new Map());
          const constraints = extra.get(second);
          if (constraints) constraints.push(...sides);
          else extra.set(second, [...sides]);
        };
        let bend = 0;
        let piece = 0;
        world.work?.debit("operations", samples.length);
        for (const { second, node, existing } of samples) {
          while (bend < vertical.length && vertical[bend]! < second) ++bend;
          const before = vertical[bend - 1] ?? sBegin;
          const after = vertical[vertical[bend] === second ? bend + 1 : bend] ?? sEnd;
          while (piece + 1 < mine.length && mine[piece + 1]!.begin <= second) ++piece;
          const knot = piece > 0 && mine[piece]!.begin === second;
          const right = sampleWay(mine[piece]!, second);
          const rightY = second === sEnd
            ? sampleVerticalAcceleration(before, second, true)
            : sampleVerticalAcceleration(second, after, false);
          // The positive floor used to integrate the pendulum supplies no
          // additional friction. At release the true lift can reach zero.
          const rightLift = Math.max(0, fall + rightY);
          const left = knot ? sampleWay(mine[piece - 1]!, second) : null;
          const leftY = left ? sampleVerticalAcceleration(before, second, true) : 0;
          const leftLift = Math.max(0, fall + leftY);
          const useLeft = left !== null &&
            AutoMovieGeometryVector3.length(left.acceleration) * rightLift > AutoMovieGeometryVector3.length(right.acceleration) * leftLift;
          // A smaller shear ratio can still lose the contact at a lift
          // change. Either side alone can require the first correction.
          const shared = left !== null && (vertical[bend] === second || !!inner || !!changing);
          let corrections: Region[] | undefined;
          for (let check = 0; check < (shared ? 2 : 1); ++check) {
            const previous = check === 0 ? useLeft : !useLeft;
            const side: AutoMovieCompilerSide = previous || second === sEnd ? "left" : "right";
            const sample = previous ? left! : right;
            const ay = previous ? leftY : rightY;
            const lift = previous ? leftLift : rightLift;
            const { place: levelPlace, acceleration: accHoriz } = sample;
            const turning: IAutoMovieVector3 = inner
              ? frame.enter(readInnerRate(inner, second, side))
              : NONE;
            const horizAcc: number = Math.sqrt(
              accHoriz.x * accHoriz.x + accHoriz.z * accHoriz.z,
            );
            const exceedsFriction: boolean =
              maxFriction < Infinity && horizAcc > maxFriction * lift * 0.99;
            const hasYawCoupling: boolean =
              (turning.x !== 0 || turning.z !== 0) &&
              Math.abs(accHoriz.x * turning.x + accHoriz.z * turning.z) >
                1e-4 * mass * lift * lift * Math.max(world.tolerance, 1e-3);
            if (!exceedsFriction && !hasYawCoupling && turning.y === 0 && !changing) continue;
            const c: IAutoMovieVector3 = {
              x: levelPlace.x,
              y: rising ? readRise(second, side).height : heightAt(second),
              z: levelPlace.z,
            };
            const acc: IAutoMovieVector3 = { x: accHoriz.x, y: ay, z: accHoriz.z };
            const carried = burdens(second, side, c);
            const pressure = readPressure(stretch, second, side, c, carried, frame);
            const raw = outlineMassRegion(
              stretch,
              second,
              side,
              c,
              acc,
              turning,
              carried,
              false,
              world,
              round,
              pressure,
            );
            if (!raw) {
              // Only the force left for the contacts consumes friction.
              // A push can reverse its direction, even on a level track.
              if (maxFriction === Infinity) continue;
              let force = stretch.source.applied.length
                ? frame.enter(pressure.applied)
                : NONE;
              for (const burden of carried) force = AutoMovieGeometryVector3.add(force, burden.force);
              const x = accHoriz.x - force.x / mass;
              const z = accHoriz.z - force.z / mass;
              const shear = Math.sqrt(x * x + z * z);
              const normal = Math.max(0, fall + ay - force.y / mass);
              if (shear === 0) continue;
              const limit = 0.95 * maxFriction * normal;
              // Yaw can consume the remaining friction below the radial limit.
              if (shear <= limit && !hasYawCoupling && turning.y === 0) continue;
              const target = shear > limit ? limit : 0.85 * shear;
              const ux = x / shear;
              const uz = z / shear;
              const shift = (shear - target) / (sample.speed * sample.speed);
              const sideLimit = { x: -ux, z: -uz, most: -(ux * node.x + uz * node.z + shift) };
              constrain(second, [sideLimit]);
              (corrections ??= []).push({ whole: { sides: [sideLimit], corners: [] }, habit: null });
              if (shear > limit) maxFrictionExcess = Math.max(maxFrictionExcess, shear - limit);
              needsFrictionPass = true;
              continue;
            }
            const dx = node.x - c.x;
            const dz = node.z - c.z;
            // Test the very same translated sides as the reserve calculation.
            // Only a miss needs intersections and a nearest-point search.
            if (raw.sides.every(({ x, z, most }) =>
              most + x * dx + z * dz - x * node.x - z * node.z >= -close,
            )) {
              continue;
            }
            const shifted = {
              sides: raw.sides.map(({ x, z, most }) => ({
                x,
                z,
                most: most + x * dx + z * dz,
              })),
              corners: raw.corners.map(({ x, z }) => ({
                x: x + dx,
                z: z + dz,
              })),
            };
            if (measureRegionReserve(shifted, node, close).reserve >= -close) continue;
            constrain(second, shifted.sides);
            (corrections ??= []).push({ whole: shifted, habit: null });
            hadPolygonCorrection = true;
          }
          // The first failing side cannot decide a common node alone.
          // Intersect its correction with the other side before re-aiming.
          let candidate = node;
          if (corrections) {
            const areas = [
              regionOf(index, second, second === sEnd ? "left" : "right"),
              shared ? regionOf(index, second, "left") : null,
            ];
            candidate = clampBy(node, [...areas, ...corrections], "wished");
            // Incompatible corrections leave the nearest point on the
            // original support. The measured load still exposes the miss.
            if (areas.some((area) => area && measureRegionReserve(area.whole, candidate, close).reserve < -close))
              candidate = clampBy(candidate, areas, "wished");
          }
          if (candidate !== node && AutoMovieGeometryVector3.distance(candidate, node) > close) {
            updated.push([second, candidate]);
            stretchChanged = true;
          } else if (existing) updated.push([second, node]);
        }
        if (stretchChanged) {
          nextLoads.set(index, updated);
          changed = true;
        }
      }
      if (!changed) break;
      if (pass >= 1 && !hadPolygonCorrection && maxFrictionExcess >= prevFrictionExcess - close)
        needsFrictionPass = false;
      prevFrictionExcess = maxFrictionExcess;
      const beforePass = current;
      const beforeWay = way;
      current = nextLoads;
      const corrected: IFollowed = followLoads(own, current);
      way = corrected.way;
      const reaimed: ILoads | null = aimLoads(own, current, way, extraSides, transfers, corrected);
      if (reaimed) {
        const candidate: IWay = followLoads(own, reaimed).way;
        // The response used in the program can differ from the final
        // varying-lift recurrence. Preserve an already feasible correction.
        if (!transfers || meets(candidate) || !meets(way)) {
          current = reaimed;
          way = candidate;
        }
      }
      checkStretches = new Set();
      for (let slot = 0; slot < own.length; ++slot) {
        const index = own[slot]!;
        const prev = beforePass.get(index);
        const curr = current.get(index);
        let moved = !prev || !curr || prev.length !== curr.length;
        if (!moved) {
          for (let i = 0; i < curr!.length; ++i) {
            if (
              prev![i]![0] !== curr![i]![0] ||
              AutoMovieGeometryVector3.distance(prev![i]![1], curr![i]![1]) > close
            ) {
              moved = true;
              break;
            }
          }
        }
        if (!moved && heights[index]) {
          // Corrections propagate through the pendulum beyond adjacent
          // stretches. Equal pressure and initial state determine the
          // same solution throughout this stretch.
          const second = stretches[index]!.begin;
          const previous = readMassWay(beforeWay, second, "right");
          const next = readMassWay(way, second, "right");
          moved = AutoMovieGeometryVector3.distance(previous.place, next.place) > close ||
            AutoMovieGeometryVector3.distance(previous.rate, next.rate) > close * speedOf(index);
        }
        if (moved) {
          checkStretches.add(index);
          if (slot > 0) checkStretches.add(own[slot - 1]!);
          if (slot + 1 < own.length) checkStretches.add(own[slot + 1]!);
        }
      }
    }
    return way;

    function sampleWay(
      piece: IWay[number],
      second: number,
    ): { readonly place: IAutoMovieVector3; readonly acceleration: IAutoMovieVector3; readonly speed: number } {
      const { speed, load } = piece.law;
      const u = second - piece.begin;
      const place = piece.read(u).place;
      if (!load) return { place, acceleration: NONE, speed };
      const pressure = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(load[0], load[1], u), load[2], u * u);
      return { place, acceleration: AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(place, pressure), speed * speed), speed };
    }

    /** The rate of a cubic is quadratic. Its two half-span means give the acceleration at either end. */
    function sampleVerticalAcceleration(t0: number, t1: number, last: boolean): number {
      if (!rising || t1 <= t0) return 0;
      const mid = t0 + (t1 - t0) / 2;
      const a = readRise(t0, "right").rate;
      const b = readRise(t1, "left").rate;
      if (mid === t0 || mid === t1) return (b - a) / (t1 - t0);
      const m = readRise(mid, "right").rate;
      const first = (m - a) / (mid - t0);
      const second = (b - m) / (t1 - mid);
      return last
        ? second + (second - first) * (t1 - mid) / (t1 - t0)
        : first - (second - first) * (mid - t0) / (t1 - t0);
    }
  }

  /** The same time intervals and changes of lift serve both the movement and its response to each load. */
  function prepareLean(own: readonly number[], nodes: ILoads) {
    const first: number = own[0]!;
    const pieces: Parameters<typeof solveMassLean>[0][number][] = [];
    const owners: { readonly stretch: number; readonly begin: number }[] = [];
    /** Where the force that lifts the mass changes over a piece, the node load of the piece and by how much `w^2` is another one at its begin, its middle and its end. */
    const lifts: (ILift | null)[] = [];
    for (const index of own) {
      const stretch: IMassStretch = stretches[index]!;
      const joins: boolean = index > first && stretch.joins.length > 0;
      const zero: IAutoMovieVector3 = joins
        ? level(joinMass(stretch, { place: NONE, rate: NONE }, frame).place)
        : NONE;
      const kept: number = joins
        ? 1 - stretch.joins.reduce((sum, { mass }) => sum + mass, 0) / stretch.source.mass
        : 1;
      const { inner, mass } = stretch.source;
      const cuts: readonly number[] = heights[index]
        ? listCuts(index, stretch, [
            ...nodes.get(index)!.map(([second]) => second),
            ...(liftCuts[index] ??= listLifts(index, stretch, speedOf(index))),
            ...(platforms[index]?.knots ?? []),
          ])
        : [stretch.begin, stretch.end];
      for (const [part, begin] of cuts.slice(0, -1).entries()) {
        const seconds: number = cuts[part + 1]! - begin;
        owners.push({ stretch: index, begin });
        const speed: number = speedOver(index, begin, cuts[part + 1]!, LIFT_FLOOR);
        const node = heights[index] ? readNodeSegment(nodes.get(index)!, begin, cuts[part + 1]!) : null;
        /** Exact parabola `[place, rate, bend]` of the load over `[begin, begin + seconds]`. */
        const read = (): readonly [IAutoMovieVector3, IAutoMovieVector3, IAutoMovieVector3] => {
          const [nodePlace, nodeRate] = node!;
          if (!inner) return [nodePlace, nodeRate, NONE];
          const spot = AutoMovieGeometryCubicPieceOperations.locateCurvePiece(
            inner.times,
            begin,
            "right",
            inner.repeats?.count ?? 1,
          );
          if (spot.outside) return [nodePlace, nodeRate, NONE];
          const press = mass * speed * speed * tallOver(index, begin, cuts[part + 1]!);
          const u0: number =
            begin - AutoMovieGeometryCubicPieceOperations.curveKnotSecond(inner.times, spot.piece, spot.pass);
          const { coefficients, width } = inner;
          const at0: number = 4 * (width * spot.piece);
          const at1: number = at0 + 4;
          const at2: number = at0 + 8;
          const toLoad = (raw: IAutoMovieVector3): IAutoMovieVector3 => {
            const turn: IAutoMovieVector3 = frame.enter(raw);
            return { x: -turn.z / press, y: 0, z: turn.x / press };
          };
          const load0: IAutoMovieVector3 = toLoad({
            x: AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, at0, u0),
            y: AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, at1, u0),
            z: AutoMovieGeometryCubicPieceOperations.cubicRate(coefficients, at2, u0),
          });
          const load1: IAutoMovieVector3 = toLoad({
            x: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, at0, u0),
            y: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, at1, u0),
            z: AutoMovieGeometryCubicPieceOperations.cubicAcceleration(coefficients, at2, u0),
          });
          const load2: IAutoMovieVector3 = toLoad({
            x: 3 * coefficients[at0 + 3]!,
            y: 3 * coefficients[at1 + 3]!,
            z: 3 * coefficients[at2 + 3]!,
          });
          return [AutoMovieGeometryVector3.add(nodePlace, load0), AutoMovieGeometryVector3.add(nodeRate, load1), load2];
        };
        const changes: readonly number[] = heights[index] && rising && seconds > world.fine
          ? changesOver(index, begin, cuts[part + 1]!, speed)
          : [0];
        // A mass is beside its load by less than its height.
        lifts.push(
          node && Math.max(...changes.map(Math.abs)) * heights[index]! > close
            ? { node, changes }
            : null,
        );
        pieces.push({
          seconds,
          speed,
          load: node ? read() : null,
          kept: part ? 1 : kept,
          shift: part ? NONE : zero,
        });
      }
    }
    return { pieces, owners, lifts };
  }

  /** Each axis follows the same equation, including both corrections for a changing lift. */
  function followPieces(
    pieces: Parameters<typeof solveMassLean>[0],
    lifts: readonly (ILift | null)[],
    begun: IAutoMovieVector3,
    ended: IAutoMovieVector3,
  ) {
    const varies: boolean = lifts.some((one) => one !== null);
    let led: typeof pieces = pieces;
    let written = solveMassLean(led, begun, ended, world.work);
    let unsettled: number | undefined;
    for (let round: number = 0; varies && round < LIFT_REFINEMENTS; ++round) {
      const before: typeof written = written;
      const prior = led;
      led = pieces.map((piece, index) => {
        const [lift, { load, seconds }] = [lifts[index]!, piece];
        if (!lift || !load) return piece;
        // The piece has one speed, so its load lies where that gives the acceleration over the true one. The force and the way from the load both change, so their product bends.
        const [one, middle, other]: readonly IAutoMovieVector3[] = lift.changes.map((
          change,
          half,
        ) => {
          const at: number = (half * seconds) / 2;
          return AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.addScaled(lift.node[0], lift.node[1], at), before[index]!(at).place), change);
        });
        const bend: IAutoMovieVector3 = AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.add(one!, other!), middle!, -2);
        return {
          ...piece,
          load: [
            AutoMovieGeometryVector3.add(load[0], one!),
            AutoMovieGeometryVector3.addScaled(load[1], AutoMovieGeometryVector3.subtract(AutoMovieGeometryVector3.subtract(other!, one!), AutoMovieGeometryVector3.scale(bend, 2)), 1 / seconds),
            AutoMovieGeometryVector3.addScaled(load[2], bend, 2 / (seconds * seconds)),
          ],
        };
      });
      written = solveMassLean(led, begun, ended, world.work);
      unsettled = undefined;
      for (let index: number = 0; index < pieces.length; ++index) {
        if (!lifts[index] || !pieces[index]!.load) continue;
        if (!settledMassLean(prior[index]!, led[index]!, before[index]!, written[index]!, close / 4)) {
          unsettled = index;
          break;
        }
      }
      if (unsettled === undefined) break;
    }
    return { led, written, unsettled };
  }

  /**
   * Seconds between two knots from which the cubics give the load back.
   *
   * Beside the way on which it would go along with a load on a parabola the mass moves by `c'' = w^2 c`. The acceleration
   * of a cubic with both ends right errs by `c'''' t^2 / 12` over the time `t`, so the load errs by `(w t)^2 / 12` of `c`
   * divided by the lowest relative vertical load `1 + change` on the piece.
   */
  function stepOf(
    { load, seconds, speed }: IWay[number]["law"],
    read: IWay[number]["read"],
    lift: ILift | null,
  ): number {
    if (!load) return Infinity;
    const [place, rate, bend] = load;
    const beside: number = Math.max(...[0, seconds].map((second) => AutoMovieGeometryVector3.distance(
      read(second).place,
      AutoMovieGeometryVector3.addScaled(AutoMovieGeometryVector3.addScaled(place, rate, second), bend, second * second + 2 / (speed * speed)),
    )));
    const minScale: number = lift
      ? Math.max(0.1, 1 + Math.min(0, ...lift.changes))
      : 1;
    return Math.min(COARSE, Math.sqrt((12 * READ * world.tolerance * minScale) / beside)) /
      speed;
  }

  /** The boundary inputs before lift feedback and the resulting movement. */
  interface IFollowed {
    readonly pieces: Parameters<typeof solveMassLean>[0];
    readonly begun: IAutoMovieVector3;
    readonly ended: IAutoMovieVector3;
    readonly way: IWay;
  }

  /** How the mass goes over a load in a run. */
  function followLoads(
    own: readonly number[],
    nodes: ILoads,
    previous?: IFollowed,
    prepared: ReturnType<typeof prepareLean> = prepareLean(own, nodes),
  ): IFollowed {
    const [first, after]: readonly [number, number] = [
      own[0]!,
      own[own.length - 1]! + 1,
    ];
    const { pieces, owners, lifts } = prepared;
    const tail: IMassStretch = stretches[after - 1]!;
    const { speed } = pieces[pieces.length - 1]!;
    const known: IMassPoint | null = beginOf(first);
    const [begun, ended]: readonly [IAutoMovieVector3, IAutoMovieVector3] = [
      known
        ? level(known.place)
        : comeTo(first, readNode(nodes.get(first)!, stretches[first]!.begin)),
      terminal(),
    ];
    // Re-read both boundaries and the prepared forcing before sharing a solve.
    // The refined baseline needs its own way even when its offset is zero.
    if (previous && !world.work && sameVector(begun, previous.begun) &&
      sameVector(ended, previous.ended) && pieces.length === previous.pieces.length &&
      pieces.every((piece, index) => {
        const before: IWay[number]["law"] = previous.pieces[index]!;
        const lift: ILift | null = lifts[index]!;
        const prior: ILift | null = previous.way[index]!.lift;
        return Object.is(piece.seconds, before.seconds) && Object.is(piece.speed, before.speed) &&
          Object.is(piece.kept, before.kept) && sameVector(piece.shift, before.shift) &&
          (piece.load === null || before.load === null
            ? piece.load === before.load
            : sameVector(piece.load[0], before.load[0]) && sameVector(piece.load[1], before.load[1]) &&
              sameVector(piece.load[2], before.load[2])) &&
          (lift === null || prior === null
            ? lift === prior
            : sameVector(lift.node[0], prior.node[0]) && sameVector(lift.node[1], prior.node[1]) &&
              lift.changes.every((change, i) => Object.is(change, prior.changes[i])));
      })) {
      const way: IWay = owners.map((owner, index) => ({
        ...previous.way[index]!, ...owner, lift: lifts[index]!,
      }));
      return { pieces, begun, ended, way };
    }
    const { led, written, unsettled } = followPieces(pieces, lifts, begun, ended);
    const way: IWay = owners.map((owner, piece) => ({
      ...owner,
      unsettled: piece === unsettled,
      law: led[piece]!,
      read: written[piece]!,
      lift: lifts[piece]!,
    }));
    return { pieces, begun, ended, way };

    function sameVector(a: IAutoMovieVector3, b: IAutoMovieVector3): boolean {
      return Object.is(a.x, b.x) && Object.is(a.y, b.y) && Object.is(a.z, b.z);
    }

    /**
     * A support at rest supplies the closing divergent component only where
     * motion has no stated continuation. A moving end asks for c + v / ω.
     * A stronger place-only row keeps its original boundary on that axis.
     *
     * @reference [Englsberger, section 5.3](https://mediatum.ub.tum.de/doc/1311519/1311519.pdf#page=68)
     */
    function terminal(): IAutoMovieVector3 {
      const stop: IMassPoint | null = stopOf(after);
      if (stop)
        return AutoMovieGeometryVector3.addScaled(level(stop.place), level(stop.rate), 1 / speed);
      const support: IAutoMovieVector3 = readNode(nodes.get(after - 1)!, tail.end);
      if (after !== stretches.length) return support;
      type Along = IMassWant["along"][number];
      if (!closing.some(({ along }: IMassWant): boolean =>
        along.some(({ rate }: Along): boolean => rate !== undefined),
      ))
        return support;
      const at: IAutoMovieVector3 = { ...support, y: heightAt(to) };
      return level(
        pullMassPlace(
          at,
          closing.map(
            ({ along, ...wish }: IMassWant): IMassWant => ({
              ...wish,
              along: along.map(
                ({ direction, place, rate }: Along): Along => ({
                  direction,
                  place: rate === undefined
                    ? AutoMovieGeometryVector3.dot(direction, at)
                    : place + rate / speed,
                }),
              ),
            }),
          ),
        ),
      );
    }
  }

  /**
   * Move the load so that the mass has its first speed at the begin and gets to each place where it
   * is wanted.
   *
   * Over a load that goes straight between those places the mass begins with a speed of its own, and
   * cuts each corner of the load by `dv / 2w` for a change `dv` of its speed. What leads it back
   * from there beside its load would ask the contacts for more than they bear.
   *
   * @returns The nodes, or `null` where they give all of it already.
   */
  function aimLoads(
    own: readonly number[],
    laid: ILoads,
    way: IWay,
    extraSides?: ReadonlyMap<number, ReadonlyMap<number, readonly ILevelSide[]>>,
    transfers?: ITransfers,
    previous?: IFollowed,
  ): ILoads | null {
    const [first, final]: readonly [number, number] = [
      own[0]!,
      own[own.length - 1]!,
    ];
    const pace: number = speedOf(first);
    const [known, stop]: readonly (IMassPoint | null)[] = [
      beginOf(first),
      stopOf(final + 1),
    ];
    const [since, over]: readonly [number, number] = [
      stretches[first]!.begin,
      stretches[final]!.end,
    ];
    // Without a stated end state, the final centre of pressure can move inside
    // its support to catch the incoming velocity (capture point ξ(over) = p(over)
    // ∈ support) either when no wish lies in the run or when a place-only wish
    // closes the run without prescribing a terminal velocity.
    const closes = final + 1 === stretches.length && !stop && (
      lines.at(-1)![0] <= since ||
      (transfers !== undefined && !closing.length) ||
      (closing.length > 0 && !closing.some(({ along }) => along.some(({ rate }) => rate !== undefined)))
    );
    // The load moves only as long as something later may be wrong by it.
    let until: number = known ? since + AHEAD / pace : -Infinity;
    /** What the mass has to go along each direction, at a second or, without one, by its first speed. */
    const wished: (Pick<ILoadAsk, "x" | "z" | "miss" | "rank"> & {
      readonly second: number | null;
      readonly range?: ITransfer;
    })[] = [];
    // First comes the speed at the begin, then the places that the supports bear, and at last what they cannot give in any time.
    const ask = (
      missing: IAutoMovieVector3,
      second: number | null,
      along: readonly IAutoMovieVector3[],
      isBorne: boolean,
    ): void => {
      for (const { x, z } of along)
        wished.push({ x, z, second, miss: missing.x * x + missing.z * z, rank: isBorne ? (second === null ? 0 : 1) : 2 });
    };
    if (known) {
      const miss = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(level(known.rate), way[0]!.read(0).rate), 1 / pace);
      const capture = AutoMovieGeometryVector3.addScaled(level(known.place), level(known.rate), 1 / pace);
      const outside = AutoMovieGeometryVector3.subtract(capture, place(first, since, "right", capture, "wished"));
      const distance = AutoMovieGeometryVector3.length(outside);
      // Only the component beyond the support boundary can yield to a reachable
      // destination. The entry velocity along the boundary still has priority.
      if (distance <= close) ask(miss, null, LEVEL, true);
      else {
        const normal = AutoMovieGeometryVector3.scale(outside, 1 / distance);
        ask(miss, null, [{ x: -normal.z, y: 0, z: normal.x }], true);
        ask(miss, null, [normal], false);
      }
    }
    let owner = first;
    let firstPiece = 0;
    let afterPiece = 0;
    for (let line = Math.max(1, firstNode(lines, since)); line < lines.length; ++line) {
      const [second, place] = lines[line]!;
      // Its supports before a flight decide where the mass is in it and where it lands.
      while (owner <= final && second > stretches[owner]!.end) ++owner;
      if (owner > final) break;
      const index = owner;
      if (stretches[index]!.begin >= second) continue;
      const next: number = index + 1;
      const meets: boolean = next <= final && stretches[index]!.end === second;
      // What joins at a landing moves the common centre, so its place says nothing before.
      if (meets && !heights[index] && stretches[next]!.joins.length) continue;
      while (firstPiece < way.length && way[firstPiece]!.stretch < index) ++firstPiece;
      afterPiece = Math.max(firstPiece, afterPiece);
      while (afterPiece < way.length && way[afterPiece]!.stretch === index) ++afterPiece;
      const there = readMassWay(way, second, "left", firstPiece, afterPiece).place;
      const ranges = transfers?.ranges.get(second);
      if (ranges) {
        for (const range of ranges) {
          const { direction, least, most } = range;
          wished.push({
            x: direction.x, z: direction.z, second, range, rank: 1,
            miss: (least + most) / 2 - AutoMovieGeometryVector3.dot(there, direction),
          });
        }
      }
      if (stop && second === over) {
        ask(AutoMovieGeometryVector3.subtract(level(stop.place), there), second, LEVEL, true);
        continue;
      }
      // Remove bounded axes before replacing two independent directions
      // with the level basis. Otherwise a rotated pair adds two soft rows.
      const along = directionsAt(second, ranges);
      if (!along.length) continue;
      const missing: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(place, there);
      const pulled: IAutoMovieVector3 = along.reduce(
        (sum, one) => AutoMovieGeometryVector3.addScaled(sum, one, AutoMovieGeometryVector3.dot(missing, one)),
        there,
      );
      const changes: boolean = meets &&
        heights[next]! > 0 &&
        !stretches[next]!.joins.length;
      // Where contacts come or go it is enough that those on one side bear it. Its speed takes it over the others.
      const regions: readonly (Region | null)[] = [
        ...(heights[index] ? [regionOf(index, second, "left")] : changes ? [] : [null]),
        ...(changes ? [regionOf(next, second, "right")] : []),
        ...(sharedCuts[index]?.has(second) ? [regionOf(index, second, "right")] : []),
      ];
      // Along one direction alone the supports may bear it anywhere aside of its way.
      const borne: IAutoMovieVector3 = nearestOf(
        pulled,
        regions.map((region) =>
          along.length > 1
            ? clampBy(pulled, [region], "wished")
            : clampAlong(pulled, along[0]!, region),
        ),
      );
      const out: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(pulled, borne);
      const short: IAutoMovieVector3 = AutoMovieGeometryVector3.subtract(borne, there);
      const isBorne: boolean = AutoMovieGeometryVector3.length(out) <= world.tolerance;
      // A wish that nothing bears asks for no more than its supports give. A mass that is farther out already goes along their border alone.
      if (isBorne || AutoMovieGeometryVector3.dot(short, out) >= 0) ask(short, second, along, isBorne);
      else if (along.length > 1)
        ask(short, second, [AutoMovieGeometryVector3.scale({ x: -out.z, y: 0, z: out.x }, 1 / AutoMovieGeometryVector3.length(out))], true);
    }
    if (wished.every(({ miss, range, second }) =>
      Math.abs(miss) <= (range ? (range.most - range.least) / 2 :
        second === null ? world.tolerance / 100 : world.tolerance),
    )) return null;
    for (const { miss, second } of wished)
      if (second !== null && Math.abs(miss) > world.tolerance)
        until = Math.max(until, second + TAKEN / pace);

    // A missed transfer is the exceptional constrained solve. Use the full
    // run for it, including the closing pressure and all nonzero responses.
    if (transfers) until = over;
    // Between two nodes that are far from each other more of them may move.
    const moving: { readonly sides: ILevelSide[]; readonly phase: number; time: number }[] = [];
    const spans: ISpan[] = [];
    const parted: Map<number, IParted[]> = new Map();
    let refinedGrid: boolean = false;
    /** Times of a pendulum since the begin. Nothing fades in the air. */
    let phase: number = 0;
    for (const index of own) {
      const { begin, end: over, joins } = stretches[index]!;
      if (!heights[index]) {
        spans.push({
          stretch: index,
          begin,
          seconds: over - begin,
          nodes: [-1, -1],
          from: phase,
          to: phase,
        });
        continue;
      }
      const nodes: IParted[] = [];
      for (
        const [second, place] of
        // Bisect twice on the two supports adjoining a missed transfer.
        partLoads(laid.get(index)!, until, (transfers?.refine.has(index) ? STEP / 4 : STEP) / speedOf(index))
      ) {
        const before: IParted | undefined = nodes.length
          ? undefined
          : parted.get(index - 1)?.slice(-1)[0];
        const goesOn: boolean = !joins.length &&
          !transfers?.split.has(index - 1) &&
          before !== undefined &&
          before.node >= 0 &&
          AutoMovieGeometryVector3.distance(before.place, place) <= close;
        // The end of a run is read from its last node, and a begin of which nothing is known from its first.
        const fixed: boolean = second > until ||
          (index === final &&
          second === over && !closes) ||
          (index === first &&
          !known &&
          second === begin);
        const last: IParted | undefined = nodes[nodes.length - 1];
        const passed: number = phase;
        if (last) phase += (second - last.second) * speedOf(index);
        const node: number = fixed
          ? -1
          : goesOn
            ? before!.node
            : moving.push({ sides: [], phase, time: 0 }) - 1;
        if (node >= 0) {
          const addSides = (side: AutoMovieCompilerSide): void => {
            for (const { x, z, most } of regionOf(index, second, side)?.whole.sides ?? [])
              moving[node]!.sides.push({ x, z, most: most - x * place.x - z * place.z });
          };
          addSides(second === over ? "left" : "right");
          if (sharedCuts[index]?.has(second)) addSides("left");
          for (const { x, z, most } of extraSides?.get(index)?.get(second) ?? [])
            moving[node]!.sides.push({ x, z, most: most - x * place.x - z * place.z });
        }
        if (last) {
          const seconds: number = second - last.second;
          spans.push({
            stretch: index,
            begin: last.second,
            seconds,
            nodes: [last.node, node],
            from: passed,
            to: phase,
          });
          for (const one of [last.node, node])
            if (one >= 0) moving[one]!.time += seconds / 2;
        }
        nodes.push({ second, place, node });
      }
      // partLoads retains every original node and only inserts between them.
      if (nodes.length !== laid.get(index)!.length) refinedGrid = true;
      parted.set(index, nodes);
    }
    if (!moving.length) return null;

    // Splitting a straight load can change the mean lift of a piece. Measure the remaining
    // distances from the very partition on which the shifted loads will be played.
    const refined: ILoads = new Map(
      [...parted].map(([index, nodes]) => [
        index,
        nodes.map(({ second, place }) => [second, place] as const),
      ]),
    );
    const prepared = prepareLean(own, refined);
    const baseline: IWay = rising
      ? followLoads(own, refined, refinedGrid ? undefined : previous, prepared).way
      : way;
    let span: number = 0;
    const intervals: solveLeanGains.IInterval[] = prepared.owners.map(({ begin }, index) => {
      const piece = prepared.pieces[index]!;
      // Every pressure node survived the lift partition. Its outgoing
      // segment owns the new piece even without an interior clock value.
      while (span + 1 < spans.length && spans[span + 1]!.begin <= begin)
        ++span;
      const ownSpan = spans[span]!;
      return {
        begin,
        seconds: piece.seconds,
        speed: piece.speed,
        kept: piece.kept,
        hasLoad: piece.load !== null,
        spanBegin: ownSpan.begin,
        spanSeconds: ownSpan.seconds,
        node0: ownSpan.nodes[0],
        node1: ownSpan.nodes[1],
        from: ownSpan.from,
        to: ownSpan.to,
        changes: prepared.lifts[index]?.changes,
      };
    });
    const gains = solveLeanGains({
      sparse: true,
      intervals,
      moving,
      wished,
      since,
      over,
      pace,
      near: 0,
      close,
      closes,
      felt: transfers ? Infinity : FELT,
      again: LIFT_REFINEMENTS,
      faint: transfers ? 0 : FAINT,
      ...(world.work && { work: world.work }),
    });
    // The shift reads the gain of each node on each wish.
    world.work?.debit("operations", moving.length * (1 + wished.length));
    const whole: number = moving.reduce((sum, { time }) => sum + time, 0);
    const offset = (second: number | null): IAutoMovieVector3 => baseline === way
      ? NONE
      : second === null
        ? AutoMovieGeometryVector3.scale(
            AutoMovieGeometryVector3.subtract(way[0]!.read(0).rate, baseline[0]!.read(0).rate),
            1 / pace,
          )
        : AutoMovieGeometryVector3.subtract(
            readMassWay(way, second, "left").place,
            readMassWay(baseline, second, "left").place,
          );
    shift ??= prepareShiftLoads();
    const shifts = shift(
      moving.map(({ sides, time }) => ({
        sides, share: time / whole, required: sides.some(({ most }) => most < -close),
      })),
      // Half of the tolerance is left to the cubics between the knots, and no first speed is seen below a hundredth of it.
      wished.map(({ x, z, miss, rank, second, range }, row): ILoadAsk => ({
        x, z, miss: miss + AutoMovieGeometryVector3.dot(offset(second), { x, y: 0, z }), rank, gains: gains[row]!, ...(second === null
          ? { spare: world.tolerance / 100, weight: BEGUN }
          : { spare: world.tolerance / 2, weight: MET }),
        ...(range && { within: changeWithin(range, second!) }),
      })),
      close,
    );
    return shifts && new Map([...parted].map(([index, nodes]) => [
      index,
      nodes.map(({ second, place, node }) => {
        const { x, z } = shifts[node] ?? NONE;
        return [second, { x: place.x + x, y: 0, z: place.z + z }] as const;
      }),
    ]));

    function changeWithin({ direction, least, most }: ITransfer, second: number): readonly [number, number] {
      const at = AutoMovieGeometryVector3.dot(readMassWay(baseline, second, "left").place, direction);
      const margin = Math.min(READ * world.tolerance, (most - least) / 2);
      return [least + margin - at, most - margin - at];
    }
  }

  /** The level directions along which the mass is wanted somewhere at a second. Two that differ leave no place open. */
  function directionsAt(second: number, ranges?: readonly ITransfer[]): readonly IAutoMovieVector3[] {
    // Two independent inequalities already cover the level plane, even
    // when neither of their normals is a soft pose axis.
    if (ranges?.length && ranges.some(({ direction }) =>
      Math.abs(AutoMovieGeometryVector3.dot(ranges[0]!.direction, direction)) < 1 - SAME)) return [];
    const [along, ...others]: readonly IAutoMovieVector3[] = (bySecond.get(second) ?? [])
      .flatMap((one) => one.along)
      .map(({ direction }) => level(direction))
      .filter((one) => AutoMovieGeometryVector3.length(one) > 0)
      .map((one) => AutoMovieGeometryVector3.scale(one, 1 / AutoMovieGeometryVector3.length(one)))
      .filter((axis) => !ranges?.some(({ direction }) => Math.abs(AutoMovieGeometryVector3.dot(axis, direction)) >= 1 - SAME));
    if (!along && ranges) return [];
    return !along || others.some((one) => Math.abs(AutoMovieGeometryVector3.dot(one, along)) < 1 - SAME)
      ? LEVEL
      : [along];
  }

  /**
   * Where a run begins that follows on supports of another kind.
   *
   * It begins over its load as long as the mass has had the time to get there from where it last was
   * known. Before that it has come as far as an even acceleration brings it, so a
   * support that lasts for a moment only does not throw the mass aside.
   */
  function comeTo(first: number, load: IAutoMovieVector3): IAutoMovieVector3 {
    let known: number = first;
    while (
      known > 0 &&
      !heights[known -
      1] &&
      !pins[known -
      1] &&
      stretches[known -
      1]!.law === "borne"
    )
      --known;
    if (
      known === first ||
      (known > 0 &&
      !heights[known -
      1] &&
      !pins[known -
      1])
    )
      return load;
    const since: number = stretches[known]!.begin;
    const until: number = stretches[first]!.begin;
    const share: number = (until -
      since) /
      (TAKEN *
      Math.sqrt(heights[first]! / fall));
    if (share >= 1) return load;
    let point: IMassPoint = known === 0
      ? start
      : pins[known - 1]
        ? pinAt(known - 1, since, "left")
        : found[known - 1]!.read(since, "left");
    for (let index: number = known; index <= first; ++index) {
      const stretch: IMassStretch = stretches[index]!;
      const before: number = index > known
        ? stretch.begin - stretches[index - 1]!.begin
        : 0;
      point =
        { place: AutoMovieGeometryVector3.addScaled(point.place, point.rate, before), rate: point.rate };
      if (index > 0 && stretch.joins.length > 0)
        point = joinMass(stretch, point, frame);
    }
    return level(
      AutoMovieGeometryVector3.addScaled(point.place, AutoMovieGeometryVector3.subtract(load, point.place), share * share),
    );
  }

  /** The seconds of a stretch at which its load begins a new piece, with both ends. */
  function listCuts(
    index: number,
    { begin, end: until, source: { inner } }: IMassStretch,
    nodes: readonly number[],
  ): readonly number[] {
    return [
      begin,
      ...sortSeconds(
          [...nodes, ...(inner ? (turns[index] ??= listCurveKnots(inner, begin, until)) : [])].filter(
            (second) => second > begin && second < until,
        ),
          0,
      ),
      until,
    ];
  }

  /** The nodes of the load in each stretch that has supports. */
  function placeLoads(own: readonly number[]): ILoads {
    const [first, final]: readonly [number, number] = [
      own[0]!,
      own[own.length - 1]!,
    ];
    const known: IMassPoint | null = beginOf(first);
    const placed: Map<number, (readonly [number, IAutoMovieVector3])[]> = new Map();
    for (const index of own) {
      if (!heights[index]) continue;
      const { begin, end: until } = stretches[index]!;
      const before = heights[index - 1] && index > first
        ? placed.get(index - 1)
        : undefined;
      const nodes: (readonly [number, IAutoMovieVector3])[] = [
        [
          begin,
          before && takes(index, begin, "right", joined(index, before[before.length - 1]![1]))
            ? joined(index, before[before.length - 1]![1])
            : index === first && known
              ? place(index, begin, "right", level(known.place), "wished")
              : place(index, begin, "right", lineAt(begin), "inner"),
        ],
      ];
      // A force-law boundary fixes the sampling time. A wish at that
      // instant still supplies the target, subject to both support areas.
      const cuts = pressureCuts[index] ?? [];
      let cut = 0;
      let line = firstNode(lines, begin);
      while (cut < cuts.length || line < lines.length) {
        const at = cuts[cut] ?? Infinity;
        const time = lines[line]?.[0] ?? Infinity;
        if (Math.min(at, time) >= until) break;
        if (time < at) {
          if (time > begin)
            nodes.push([time, place(index, time, "right", lines[line]![1], "wished")]);
          ++line;
        } else {
          const target = time === at ? lines[line++]![1] : lineAt(at);
          nodes.push([at, clampBy(target, [
            regionOf(index, at, "left"), regionOf(index, at, "right"),
          ], "wished")]);
          ++cut;
        }
      }
      nodes.push([until, endOf(index, until)]);
      placed.set(index, nodes);
    }
    return placed;

    function endOf(index: number, second: number): IAutoMovieVector3 {
      const trailingFree: boolean =
        index === final &&
        second < to &&
        stretches.slice(index + 1).every(({ law }) => law === "free");
      if (second === to || trailingFree) {
        const stated = (second === to ? end : stopOf(final + 1)) || wantedAt(second);
        const target = !stated && index > 0 && standingPlace(index, second);
        return place(index, second, "left", target || lineAt(second), stated ? "wished" : "kept");
      }
      const rule = wantedAt(second) ? "wished" : "inner";
      if (
        index === final ||
        !heights[index +
        1] ||
        stretches[index +
        1]!.joins.length
      )
        return place(index, second, "left", lineAt(second), rule);
      const shared: IAutoMovieVector3 = clampBy(
        lineAt(second),
        [regionOf(index, second, "left"), regionOf(index + 1, second, "right")],
        rule,
      );
      return takes(index, second, "left", shared)
        ? shared
        : place(index, second, "left", lineAt(second), rule);
    }
  }

  /** Once another chain plants after the last aim, balance about the
   * middle of the final pressure region. Its outline already accounts
   * for loads, friction and any preferred parts of the contacts. */
  function standingPlace(index: number, second: number): IAutoMovieVector3 | null {
    const { begin, source: { reaches } } = stretches[index]!;
    if (!reaches || reaches.length < 2 || lines.at(-1)![0] >= begin ||
      reaches.length <= (stretches[index - 1]?.source.reaches?.length ?? 0) ||
      reaches.some(({ fixed }) => !fixed)) return null;
    // A second patch on a planted limb changes its pressure outline,
    // but does not make another limb take a share of the final load.
    const previous = stretches[index - 1]?.source.reaches;
    if (previous && reaches.every(({ branch }) => branch !== undefined)) {
      const planted = new Set(previous.filter(({ fixed }) => fixed).map(({ branch }) => branch));
      if (reaches.every(({ branch }) => planted.has(branch))) return null;
    }
    const region = regionOf(index, second, "left");
    const corners = (region?.habit ?? region?.whole)?.corners;
    if (!corners?.length) return null;
    // Corner intersections are unordered. A bevel may add many of them
    // without materially changing the area carrying the standing load.
    if (corners.length === 1) return { ...corners[0]!, y: 0 };
    if (corners.length === 2)
      return { x: (corners[0]!.x + corners[1]!.x) / 2, y: 0, z: (corners[0]!.z + corners[1]!.z) / 2 };
    const outline = AutoMovieGeometryPlanarHull.prepareVertices("x", "z")(corners);
    const centre = AutoMovieGeometryPlanarGeometry.outlineCentroid(
      outline.map(({ x, z }) => ({ x, y: z })),
    );
    return { x: centre.x, y: 0, z: centre.y };
  }

  function wantedAt(second: number): boolean {
    const next = Math.max(1, firstNode(lines, second));
    return lines[next]?.[0] === second;
  }

  /** The load of a stretch with more mass, from that of the mass before. */
  function joined(index: number, load: IAutoMovieVector3): IAutoMovieVector3 {
    const stretch: IMassStretch = stretches[index]!;
    return stretch.joins.length
      ? place(
          index,
          stretch.begin,
          "right",
          level(joinMass(stretch, { place: load, rate: NONE }, frame).place),
          "wished",
        )
      : load;
  }

  /** Whether the supports of a stretch bear a load at a place. */
  function takes(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: IAutoMovieVector3,
  ): boolean {
    const region: Region | null = regionOf(index, second, side);
    return !region ||
      measureRegionReserve(region.whole, at, close).reserve >= -close;
  }

  function place(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: IAutoMovieVector3,
    rule: Parameters<typeof clampMassPlace>[2],
  ): IAutoMovieVector3 {
    return clampBy(at, [regionOf(index, second, side)], rule);
  }

  function clampBy(
    at: IAutoMovieVector3,
    regions: readonly (Region | null)[],
    rule: Parameters<typeof clampMassPlace>[2],
  ): IAutoMovieVector3 {
    const { x, z } = clampMassPlace(
      at,
      regions.flatMap((one) => one ?? []),
      rule,
      close,
      typeof close === "number",
    );
    return { x, y: 0, z };
  }

  function regionOf(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
  ): Region | null {
    const key: string = `${index}/${side}/${second}`;
    const known: Region | null | undefined = outlined.get(key);
    if (known !== undefined) return known;
    const region: Region | null = outlineAt(index, second, side, {
      ...lineAt(second),
      y: heightAt(second),
    });
    outlined.set(key, region);
    return region;
  }

  /**
   * What the limbs turn about a level axis moves the load, which the pendulum follows. What they turn about the
   * upright one takes a part of the friction, so the load cannot get as near to a border. Where no place gives that turn, the
   * mass stays over its supports all the same.
   */
  function outlineAt(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: IAutoMovieVector3,
  ): Region | null {
    const stretch: IMassStretch = stretches[index]!;
    const pushes: readonly IMassBurden[] = burdens(second, side, at);
    // Static contacts can retain caller-owned points. Only fresh patch intersections
    // can supply the origin that projection reads after a successful search.
    let first: IAutoMovieVector3 | undefined;
    const pressure: ReturnType<typeof readPressure> = readPressure(
      stretch, second, side, at, pushes, frame,
      world.ownedFrame === frame && !world.work ? (face) => { first ??= face.habit?.[0]; } : undefined,
    );
    const outline = (habit: boolean, turning: IAutoMovieVector3) =>
      outlineMassRegion(
        stretch,
        second,
        side,
        at,
        NONE,
        turning,
        pushes,
        habit,
        world,
        round,
        pressure,
      );
    const { y }: IAutoMovieVector3 = frame.enter(
      readInnerRate(stretch.source.inner, second, side),
    );
    let turning: IAutoMovieVector3 = { x: 0, y, z: 0 };
    let whole = outline(false, turning);
    if (!whole && y !== 0) {
      turning = NONE;
      whole = outline(false, turning);
    }
    if (!whole) return null;
    if (!stretch.source.contacts.some(({ at: { habit } }) => habit))
      return { whole, habit: null };
    if (!first) return { whole, habit: outline(true, turning) };
    type Preferred = ILevelRegion | null;
    let preferred: Preferred | (() => Preferred) = outlineMassRegion<() => Preferred>(
      stretch, second, side, at, NONE, turning, pushes, true, world, round, pressure,
      (read, origin) => origin === first ? read : undefined,
    );
    if (typeof preferred !== "function") return { whole, habit: preferred };
    return {
      whole,
      get habit(): Preferred {
        if (typeof preferred === "function") preferred = preferred();
        return preferred;
      },
    };
  }

  /** How fast a mass over a stretch runs away from its load. */
  function speedOf(index: number): number {
    const { begin, end: until } = stretches[index]!;
    speeds[index] ??= speedOver(index, begin, until);
    return speeds[index];
  }

  /** The same between two seconds of the stretch, with the force that lifts the mass there or lets it down. */
  function speedOver(
    index: number,
    begin: number,
    until: number,
    floor: number = BORNE,
  ): number {
    // A flight needs none. That of a second at one metre keeps the numbers in size.
    if (!heights[index]) return 1;
    const lifted: number = rising
      ? (readRise(until, "left").rate - readRise(begin, "right").rate) / (until - begin)
      : 0;
    return Math.sqrt(
      Math.max(fall * floor, fall + lifted) / tallOver(index, begin, until),
    );
  }

  /** By which part the square of that is another one at the first of two seconds, between both and at the last, where the mass is lifted on one cubic between them. */
  function changesOver(
    index: number,
    begin: number,
    until: number,
    speed: number,
  ): readonly number[] {
    const time: number = until - begin;
    const first = readRise(begin, "right").rate;
    const last = readRise(until, "left").rate;
    const [a, b] = liftEnds(begin, until, first, last);
    const change = (second: number, lifted: number, side: AutoMovieCompilerSide): number =>
      Math.max(0, fall + lifted) / (tallOver(index, second, second, side) *
        speed *
        speed) -
        1;
    return [
      change(begin, a, "right"),
      change(begin + time / 2, (last - first) / time, "right"),
      change(until, b, "left"),
    ];
  }

  /** A quadratic velocity has secants equal to acceleration at their own midpoints. */
  function liftEnds(begin: number, end: number, first: number, last: number): readonly [number, number] {
    const time = end - begin;
    const mid = begin + time / 2;
    if (mid <= begin || mid >= end) {
      const mean = (last - first) / time;
      return [mean, mean];
    }
    const rate = readRise(mid, "right").rate;
    const left = (rate - first) / (mid - begin);
    const right = (last - rate) / (end - mid);
    return [
      left - (right - left) * ((mid - begin) / time),
      right + (right - left) * ((end - mid) / time),
    ];
  }

  /** How high the mass is over the ground of a stretch in the middle between two seconds. */
  function tallOver(index: number, begin: number, until: number, edge?: AutoMovieCompilerSide): number {
    const mean: number = heights[index]!;
    const lift = platforms[index];
    if (!rising && !lift) return mean;
    const { begin: from, end: to } = stretches[index]!;
    const mid = begin + (until - begin) / 2;
    const side = edge ?? (mid === until ? "left" : "right");
    const relative = (rising ? readRise(mid, side).height : heightAt(mid)) - (lift?.read(mid, side) ?? 0);
    const tall = mean + (relative - heightAt((from + to) / 2));
    return tall > 0 ? tall : mean;
  }

  /** The seconds in a stretch between which the force that lifts the mass counts as even. */
  function listLifts(
    stretchIndex: number,
    { begin, end: until }: IMassStretch,
    speed: number,
  ): readonly number[] {
    if (!rising) return [];
    // The first pressure fit visits the stretches in order. Later fits
    // reuse liftCuts. Each change separates two independent velocity laws.
    orderedRise ??= [...rising.seconds].sort((a, b) => a - b);
    const knots: number[] = [begin];
    while (nextRise < orderedRise.length && orderedRise[nextRise]! < until) {
      const second = orderedRise[nextRise++]!;
      if (second > knots[knots.length - 1]!) knots.push(second);
    }
    knots.push(until);
    liftKnots[stretchIndex] = knots;
    return knots.flatMap((since, index) => {
      const next: number | undefined = knots[index + 1];
      if (next === undefined) return [];
      const dt: number = next - since;
      const one = readRise(since, "right");
      const other = readRise(next, "left");
      const slope: number = (other.height - one.height) / dt;
      // An even way up or down asks for no force. Detect steep lift ramps on
      // short spans via velocity spread as well as position sag (which scales as dt^2).
      const rateSpread: number = Math.abs(one.rate - slope) + Math.abs(other.rate - slope);
      const turns: boolean =
        rateSpread * dt > world.tolerance / 2 ||
        rateSpread > (fall * LIFT_CHANGE * dt) / 8;
      if (!turns) return [since];
      const [a0, a1] = liftEnds(since, next, one.rate, other.rate);
      const l0: number = Math.max(0, fall + a0);
      const l1: number = Math.max(0, fall + a1);
      const meanLift: number = Math.max(fall * LIFT_FLOOR, fall + (other.rate - one.rate) / dt);
      const localSpeed: number = Math.sqrt(meanLift / tallOver(stretchIndex, since, next));
      const liftParts: number = Math.min(
        MAX_LIFT_PARTS,
        Math.ceil(Math.abs(a1 - a0) / (2 * meanLift * LIFT_CHANGE)),
      );
      const count: number = Math.max(1, Math.ceil(dt * Math.max(speed, localSpeed) / FINE), liftParts);
      // When normal load approaches zero at one edge (takeoff release or smooth landing),
      // grade cuts geometrically toward the low-load edge with ratio 2/3 so every interior
      // piece stays inside the 0.25 relative lift-change budget while the near-zero tail
      // shrinks exponentially within MAX_LIFT_PARTS.
      const lowLift: number = Math.min(l0, l1);
      if (count >= 3 && lowLift < 0.25 * meanLift && l0 !== l1) {
        const graded: number = Math.min(MAX_LIFT_PARTS, Math.max(count, 6));
        const cuts: number[] = [since];
        if (l1 < l0) {
          let tail: number = 2 / 3;
          for (let part: number = 1; part < graded; ++part, tail *= 2 / 3)
            cuts.push(since + dt * (1 - tail));
        } else {
          let head: number = 2 / 3;
          for (let part: number = 1; part < graded; ++part, head *= 2 / 3)
            cuts.push(since + dt * head);
          cuts.sort((a, b) => a - b);
        }
        return cuts;
      }
      return Array.from({ length: count }, (_, part) => since + (dt * part) / count);
    });
  }
}

type Region = Parameters<typeof clampMassPlace>[1][number];

/** Position rows by wish time and the stretches whose pressure nodes can move independently. */
interface ITransfers {
  readonly ranges: Map<number, readonly ITransfer[]>;
  readonly refine: Set<number>;
  readonly split: Set<number>;
}

/** Declared range at a transfer between two supporting sets. */
interface ITransfer {
  readonly direction: IAutoMovieVector3;
  readonly least: number;
  readonly most: number;
}

/** The nodes of the load in each stretch that has supports. It goes straight between them. */
type ILoads = ReadonlyMap<number, readonly (readonly [second: number, place: IAutoMovieVector3])[]>;

/** The movement over a run, piece by piece. */
type IWay = readonly {
  readonly unsettled: boolean;
  readonly stretch: number;
  readonly begin: number;
  readonly law: Parameters<typeof solveMassLean>[0][number];

  /** Used only to choose the final playback knots. */
  readonly lift: ILift | null;

  /** Where the mass is at some seconds since the begin of the piece. */
  readonly read: (seconds: number) => IMassPoint;
}[];

/** Node load and relative changes of squared pendulum speed over one piece. */
interface ILift {
  readonly node: readonly [place: IAutoMovieVector3, rate: IAutoMovieVector3];
  readonly changes: readonly number[];
}

/** A node of a load, and which one of those that move it is, or -1. */
interface IParted {
  readonly second: number;
  readonly place: IAutoMovieVector3;
  readonly node: number;
}

/** A time in which the load goes straight between two nodes, or a flight. */
interface ISpan {
  readonly stretch: number;
  readonly begin: number;
  readonly seconds: number;

  /** Which of the nodes that move it lie at both ends, or -1. */
  readonly nodes: readonly [number, number];

  /** Times of a pendulum at both ends. */
  readonly from: number;
  readonly to: number;
}

/** The nodes of a load, with more of them on its straight ways as far as a second. */
function partLoads(
  nodes: readonly (readonly [second: number, place: IAutoMovieVector3])[],
  until: number,
  step: number,
): readonly (readonly [second: number, place: IAutoMovieVector3])[] {
  return nodes.flatMap(([second, place], index) => {
    const [ahead, next] = nodes[index + 1] ?? [second, place];
    const most: number = Math.min(ahead, until);
    const count: number = Math.max(0, Math.ceil((most - second) / step));
    const inner = Array.from({ length: count }, (
      _,
      part,
    ): readonly [number, IAutoMovieVector3] => {
      const share: number = ((most - second) * (part + 1)) / (count * (ahead - second));
      return [second + share * (ahead - second), AutoMovieGeometryVector3.addScaled(place, AutoMovieGeometryVector3.subtract(next, place), share)];
    });
    // The last one is the next node itself, or stands where nothing behind it moves any more.
    return [[second, place] as const, ...(ahead > until ? inner : inner.slice(0, -1))];
  });
}

/** Bring a place along a direction to where a region reaches in it. */
function clampAlong(
  place: IAutoMovieVector3,
  along: IAutoMovieVector3,
  region: Region | null,
): IAutoMovieVector3 {
  const reaches: readonly number[] = (region?.whole.corners ?? []).map(
    ({ x, z }) => x * along.x + z * along.z,
  );
  if (reaches.length === 0) return place;
  const at: number = AutoMovieGeometryVector3.dot(place, along);
  return AutoMovieGeometryVector3.addScaled(
    place,
    along,
    Math.min(Math.max(at, Math.min(...reaches)), Math.max(...reaches)) - at,
  );
}

/** First node at or after a second, or the number of nodes. */
function firstNode(nodes: readonly (readonly [number, IAutoMovieVector3])[], second: number): number {
  let low = 0;
  let high = nodes.length;
  while (low < high) {
    const mid = (low + high) >>> 1;
    if (nodes[mid]![0] < second) low = mid + 1;
    else high = mid;
  }
  return low;
}

/** Where a load that goes straight between its nodes is at a second. */
function readNode(
  nodes: readonly (readonly [second: number, place: IAutoMovieVector3])[],
  second: number,
): IAutoMovieVector3 {
  const index = firstNode(nodes, second);
  const next = index === nodes.length ? 1 : Math.max(1, index);
  const [since, before] = nodes[next - 1]!;
  const [until, after] = nodes[next]!;
  return AutoMovieGeometryVector3.addScaled(
    before,
    AutoMovieGeometryVector3.subtract(after, before),
    (second - since) / (until - since),
  );
}

/** Every node is a cut. The first node at or beyond the end closes this segment. */
function readNodeSegment(
  nodes: readonly (readonly [second: number, place: IAutoMovieVector3])[],
  begin: number,
  end: number,
): readonly [place: IAutoMovieVector3, rate: IAutoMovieVector3] {
  const next = Math.min(nodes.length - 1, Math.max(1, firstNode(nodes, end)));
  const [since, before] = nodes[next - 1]!;
  const [until, after] = nodes[next]!;
  const span: number = until - since;
  if (span <= 0) return [before, NONE];
  const rate: IAutoMovieVector3 = AutoMovieGeometryVector3.scale(AutoMovieGeometryVector3.subtract(after, before), 1 / span);
  return [AutoMovieGeometryVector3.addScaled(before, rate, begin - since), rate];
}
