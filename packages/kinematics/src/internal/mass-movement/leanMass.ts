import {
  AutoMovieGeometryCubicPieceOperations as Cubic,
  AutoMovieGeometryPlanarGeometry,
  AutoMovieGeometryPlanarHull,
  AutoMovieGeometryVector3 as V,
} from "@automovie/geometry";
import type {
  AutoMovieCompilerSide,
  IAutoMovieVector3 as Vector,
} from "@automovie/interface";

import { BORNE } from "./BORNE";
import type { IBearingQuestion } from "./IBearingQuestion";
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
import { measureRegionReserve } from "./measureRegionReserve";
import { nearestOf } from "./nearestOf";
import { outlineMassRegion } from "./outlineMassRegion";
import { prepareGroundLift } from "./prepareGroundLift";
import { prepareRoundSupport } from "./prepareRoundSupport";
import { prepareShiftLoads } from "./prepareShiftLoads";
import { pullMassPlace } from "./pullMassPlace";
import { readInnerRate } from "./readInnerRate";
import { readMassLeads } from "./readMassLeads";
import { readMassWay as readWay } from "./readMassWay";
import { sameSupportContacts } from "./sameSupportContacts";
import { solveLeanGains } from "./solveLeanGains";
import { solveMassLean } from "./solveMassLean";
import { sortSeconds } from "./sortSeconds";

const NONE: Vector = { x: 0, y: 0, z: 0 };

/** Part of a pendulum's time over which the force that lifts a mass counts as even. */
const FINE: number = 0.25;

/** Maximum Picard refinements for changing vertical lift; stops early once successive passes agree within `close / 4`. */
const AGAIN: number = 8;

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
const LEVEL: readonly Vector[] = [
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
 * @returns For each stretch its way, or `null` where keys lead.
 */
export function leanMass(
  { stretches, start, end, wants }: IMassCourse,
  world: IMassWorld,
  burdens: (
    second: number,
    side: AutoMovieCompilerSide,
    centre: Vector,
  ) => readonly IMassBurden[],
  rising: IMassTrack | null = null,
): readonly (IMassLean | null)[] {
  const { frame, fall, close, near } = world;
  const from: number = stretches[0]!.begin;
  const to: number = stretches[stretches.length - 1]!.end;
  const last: Vector = (end ?? start).place;
  const heightAt = (second: number): number =>
    start.place.y + ((second - from) / (to - from)) * (last.y - start.place.y);
  const level = ({ x, z }: Vector): Vector => ({ x, y: 0, z });

  const found: (IMassLean | null)[] = stretches.map(() => null);
  if (!(fall > 0)) return found;
  const leads: readonly (readonly IMassLed[])[] = stretches.map((one) =>
    readMassLeads(one, frame),
  );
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
  const lines: readonly (readonly [second: number, place: Vector])[] = listLines();
  /** Supports under the way itself, by stretch, side and second. Each is asked for by its clamp and by its checks. */
  const outlined: Map<string, Region | null> = new Map();
  /** Request-scoped load shifter reusing prepared quadratic solvers across passes in this lean. */
  const shift = prepareShiftLoads();
  // The contact geometry can stay fixed while pressure and torque change.
  // Compare after rotation and ray expansion, including all force limits.
  let lastRound: {
    readonly contacts: IBearingQuestion["contacts"];
    readonly read: ReturnType<typeof prepareRoundSupport>;
  } | undefined;
  function round(question: IBearingQuestion) {
    const { contacts } = question;
    if (!lastRound || !sameSupportContacts(lastRound.contacts, contacts))
      lastRound = { contacts, read: prepareRoundSupport(contacts, world.tolerance, false) };
    return lastRound.read(question);
  }
  // A new pressure partition changes neither the vertical track nor the
  // angular momentum curve. Reuse only their original, unmerged cuts.
  const speeds: number[] = [];
  let riseKnots: ReadonlySet<number> | undefined;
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
  const turns: (readonly number[])[] = [];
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
  function listLines(): readonly (readonly [number, Vector])[] {
    const pinned: readonly (readonly [number, Vector])[] = stretches.flatMap(
      ({ begin, end: until, joins }, index) => (pins[index]
        ? [
            ...(index > 0 && !joins.length ? [[begin, level(pinAt(index, begin, "right").place)] as const] : []),
            [until, level(pinAt(index, until, "left").place)] as const,
          ]
        : []),
    );
    const found: (readonly [number, Vector])[] = [[from, level(start.place)]];
    const times = wants.map((one) => one.second);
    const seconds = sortSeconds([...times, ...pinned.map(([one]) => one)], near);
    // Keep declaration order. A wish between two kept times may be within
    // tolerance of both, even though the kept times are farther apart.
    for (const [index, time] of times.entries()) {
      const wish = wants[index]!;
      if (!end && Math.abs(time - to) <= near) closing.push(wish);
      let low = 0;
      let high = seconds.length;
      while (low < high) {
        const mid = (low + high) >>> 1;
        if (time - seconds[mid]! > near) low = mid + 1;
        else high = mid;
      }
      for (let i = low; i < seconds.length && seconds[i]! - time <= near; ++i) {
        const second = seconds[i]!;
        const list = bySecond.get(second);
        if (list) list.push(wish);
        else bySecond.set(second, [wish]);
      }
    }
    let first = 0;
    for (const second of seconds) {
      if (end && to - second <= near) break;
      while (first < pinned.length && second - pinned[first]![0] > near) ++first;
      const candidate = pinned[first];
      const pin = candidate && candidate[0] - second <= near ? candidate : undefined;
      const own = pin ? [] : (bySecond.get(second) ?? []).filter((one) =>
        one.along.some(({ direction: { x, z } }) => x || z),
      );
      const before: Vector = found[found.length - 1]![1];
      if (pin) found.push([second, pin[1]]);
      else if (own.length)
        found.push([second, level(pullMassPlace({ ...before, y: heightAt(second) }, own))]);
    }
    if (end) found.push([to, level(last)]);
    return found;
  }

  /** Where the mass would be if it went evenly between those places. */
  function lineAt(second: number): Vector {
    const next = firstNode(lines, second);
    if (next === lines.length) return lines[lines.length - 1]![1];
    const [until, place] = lines[next]!;
    const [since, before] = lines[Math.max(0, next - 1)]!;
    return until > since
      ? V.addScaled(
          before,
          V.subtract(place, before),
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
    let way: IWay = followLoads(own, laid);
    const aimed: ILoads | null = aimLoads(own, laid, way);
    if (aimed) way = followLoads(own, aimed);
    way = tightenTurning(own, aimed ?? laid, way);
    let cursor = 0;
    for (const index of own) {
      const begin = cursor;
      while (cursor < way.length && way[cursor]!.stretch === index) ++cursor;
      const mine = way.slice(begin, cursor);
      const { end: until } = stretches[index]!;
      found[index] = {
        run: number,
        // A bend of the load is a knot already, so the ones between are counted from there.
        seconds: mine.flatMap(({ begin, law, read, lift }, piece) => {
          const step = stepOf(law, read, lift);
          const over: number = mine[piece + 1]?.begin ?? until;
          // A part too short to be read would take the place of the bend behind it.
          const count: number = Math.max(1, Math.min(Math.ceil((over - begin) / step), Math.floor((over - begin) / world.fine)));
          return Array.from({ length: count }, (_, part) => begin + ((over - begin) * part) / count).slice(piece ? 0 : 1);
        }),
        read: (second, side) => readWay(mine, second, side),
      };
    }
  }

  /**
   * Tighten load nodes where simultaneous horizontal acceleration and horizontal
   * limb pitching couple into yaw friction (`M_{p,y} = H'_y + (a_x H'_x + a_z H'_z) / (g + a_y)`),
   * chamfering polygon corners inward beyond what zero-acceleration `outlineAt` sees,
   * or where wide-stance horizontal acceleration exceeds the Coulomb friction cone
   * (`||a_horiz|| > mu * (g + a_y)`, #8517).
   * Skips immediately with zero extra work when no stretch has `inner` or finite friction.
   */
  function tightenTurning(
    own: readonly number[],
    initial: ILoads,
    way: IWay,
  ): IWay {
    const maxFrictionOf = (index: number): number => {
      const contacts = stretches[index]!.source.contacts;
      if (contacts.length === 0) return Infinity;
      let highest: number = 0;
      for (const { at: { friction, pull } } of contacts) {
        if (pull === Infinity || friction === null) return Infinity;
        if (friction > highest) highest = friction;
      }
      return highest > 0 ? highest : Infinity;
    };
    const frictions: readonly number[] = own.map((index) =>
      heights[index]! > 0 ? maxFrictionOf(index) : Infinity,
    );
    const active = own.filter((index, slot) =>
      heights[index]! > 0 &&
      (stretches[index]!.source.inner !== null || frictions[slot]! < Infinity),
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
    for (let pass = 0; pass < 3; ++pass) {
      if (pass >= 2 && !needsFrictionPass) break;
      needsFrictionPass = false;
      let changed: boolean = false;
      const nextLoads: Map<number, readonly (readonly [number, Vector])[]> = new Map(current);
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
        const samples: { readonly second: number; readonly node: Vector; readonly existing: boolean }[] = [];
        const checks: readonly number[] = !inner
          ? []
          : flies
            ? mine.map(({ begin }) => begin)
            : (checksByStretch[index] ??= sortSeconds(turns[index]!, near));
        let cut = 0;
        for (let i = 0; i < nodes.length; ++i) {
          const [t, p] = nodes[i]!;
          samples.push({ second: t, node: p, existing: true });
          if (i + 1 === nodes.length) continue;
          const [tNext, pNext] = nodes[i + 1]!;
          const mid = (t + tNext) / 2;
          let midpoint = pass === 0 && mid > t + near && tNext > mid + near;
          const insert = (second: number): void => {
            const node = V.addScaled(p, V.subtract(pNext, p), (second - t) / (tNext - t));
            samples.push({ second, node, existing: false });
          };
          while (cut < checks.length && checks[cut]! < tNext - near) {
            const second = checks[cut++]!;
            if (second <= t + near) continue;
            if (midpoint && mid < second - near) insert(mid);
            if (mid <= second + near) midpoint = false;
            insert(second);
          }
          if (midpoint) insert(mid);
        }
        let stretchChanged = false;
        const updated: (readonly [number, Vector])[] = [];
        // partLoads preserves each inserted node's exact second. The two
        // sides share that node within a stretch, never across stretches.
        const constrain = (second: number, sides: readonly ILevelSide[]): void => {
          let extra = extraSides.get(index);
          if (!extra) extraSides.set(index, extra = new Map());
          const constraints = extra.get(second);
          if (constraints) constraints.push(...sides);
          else extra.set(second, [...sides]);
        };
        // Keep the rate difference on the measured side of the lift.
        // A short unloading ramp may already have recovered by the end
        // of the ordinary window. Moving pressure nodes do not change it.
        const vertical = liftKnots[index] ?? [];
        const window = Math.min(1e-4, (sEnd - sBegin) / 4);
        let bend = 0;
        let piece = 0;
        for (const { second, node, existing } of samples) {
          while (bend < vertical.length && vertical[bend]! < second) ++bend;
          const before = vertical[bend - 1] ?? sBegin;
          const after = vertical[vertical[bend] === second ? bend + 1 : bend] ?? sEnd;
          while (piece + 1 < mine.length && mine[piece + 1]!.begin <= second) ++piece;
          const knot = inner && piece > 0 && mine[piece]!.begin === second;
          const right = sampleWay(mine[piece]!, second);
          const rightY = second === sEnd
            ? sampleVerticalAcceleration(Math.max(before, second - window), second)
            : sampleVerticalAcceleration(second, Math.min(after, second + window));
          const rightLift = Math.max(fall * LIFT_FLOOR, fall + rightY);
          const left = knot ? sampleWay(mine[piece - 1]!, second) : null;
          const leftY = left ? sampleVerticalAcceleration(Math.max(before, second - window), second) : 0;
          const leftLift = Math.max(fall * LIFT_FLOOR, fall + leftY);
          const useLeft = left !== null &&
            V.length(left.acceleration) * rightLift > V.length(right.acceleration) * leftLift;
          // The larger friction ratio need not give the smaller pressure
          // reserve. On a grounded run, revisit the other side of a lift
          // knot after the first correction. Flight ramps couple the two
          // supports and are checked on their own partition above.
          const shared = pass > 0 && !flies && left && rising &&
            leftLift > fall * LIFT_FLOOR && rightLift > fall * LIFT_FLOOR &&
            (riseKnots ??= new Set(orderedRise!)).has(second);
          let candidate = node;
          let prior: Region | undefined;
          for (let check = 0; check < (shared ? 2 : 1); ++check) {
            const previous = check === 0 ? useLeft : !useLeft;
            const side: AutoMovieCompilerSide = previous || second === sEnd ? "left" : "right";
            const sample = previous ? left! : right;
            const ay = previous ? leftY : rightY;
            const lift = previous ? leftLift : rightLift;
            const { place: levelPlace, acceleration: accHoriz } = sample;
            const turning: Vector = inner
              ? frame.enter(readInnerRate(inner, second, side))
              : NONE;
            const horizAcc: number = Math.sqrt(
              accHoriz.x * accHoriz.x + accHoriz.z * accHoriz.z,
            );
            const exceedsFriction: boolean =
              maxFriction < Infinity && horizAcc > maxFriction * lift * 0.99;
            const hasYawCoupling: boolean =
              (turning.x !== 0 || turning.z !== 0) &&
              Math.abs(accHoriz.x * turning.x + accHoriz.z * turning.z) / lift >
                1e-4 * mass * lift * Math.max(world.tolerance, 1e-3);
            if (!exceedsFriction && !hasYawCoupling) continue;
            const c: Vector = {
              x: levelPlace.x,
              y: rising ? readRise(second, side).height : heightAt(second),
              z: levelPlace.z,
            };
            const acc: Vector = { x: accHoriz.x, y: ay, z: accHoriz.z };
            const raw = outlineMassRegion(
              stretch,
              second,
              side,
              c,
              acc,
              turning,
              burdens(second, side, c),
              false,
              world,
              round,
            );
            if (!raw) {
              // Only the dominant demand sets the radial friction correction.
              if (check !== 0) continue;
              // No contact placement can bear this horizontal acceleration (e.g., wide-stance
              // Coulomb friction violation ||a_horiz|| > mu * (g + a_y)): pull `node` radially
              // toward the centre of mass along `accHoriz` and add the corresponding half-space
              // so `aimLoads` preserves the friction-cone limit.
              if (horizAcc > 0 && maxFriction < Infinity) {
                const omegaSq: number = sample.speed * sample.speed;
                const targetAcc: number = 0.95 * maxFriction * lift;
                const ratio: number =
                  horizAcc > targetAcc ? targetAcc / horizAcc : 0.85;
                const pullScale: number = (1 - ratio) / omegaSq;
                const targetNode: Vector = {
                  x: node.x + pullScale * accHoriz.x,
                  y: 0,
                  z: node.z + pullScale * accHoriz.z,
                };
                const ux: number = accHoriz.x / horizAcc;
                const uz: number = accHoriz.z / horizAcc;
                const sideLimit: ILevelSide = {
                  x: -ux,
                  z: -uz,
                  most: -(ux * targetNode.x + uz * targetNode.z),
                };
                constrain(second, [sideLimit]);
                const clamped: Vector = clampBy(
                  targetNode,
                  [regionOf(index, second, side)],
                  "wished",
                );
                if (V.distance(clamped, node) > close) {
                  candidate = clamped;
                  needsFrictionPass = true;
                  break;
                }
              }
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
            const limit = check === 0 ? close : world.tolerance;
            if (measureRegionReserve(shifted, node, close).reserve >= -limit) continue;
            constrain(second, shifted.sides);
            const pressure = { whole: shifted, habit: null };
            candidate = clampBy(node, [regionOf(index, second, side), prior ?? null, pressure], "wished");
            prior = pressure;
          }
          if (candidate !== node && V.distance(candidate, node) > close) {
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
      const beforePass = current;
      current = nextLoads;
      way = followLoads(own, current);
      const reaimed: ILoads | null = aimLoads(own, current, way, extraSides);
      if (reaimed) {
        current = reaimed;
        way = followLoads(own, current);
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
              Math.abs(prev![i]![0] - curr![i]![0]) > near ||
              V.distance(prev![i]![1], curr![i]![1]) > close
            ) {
              moved = true;
              break;
            }
          }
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
    ): { readonly place: Vector; readonly acceleration: Vector; readonly speed: number } {
      const { speed, load } = piece.law;
      const u = second - piece.begin;
      const place = piece.read(u).place;
      if (!load) return { place, acceleration: NONE, speed };
      const pressure = V.addScaled(V.addScaled(load[0], load[1], u), load[2], u * u);
      return { place, acceleration: V.scale(V.subtract(place, pressure), speed * speed), speed };
    }

    function sampleVerticalAcceleration(t0: number, t1: number): number {
      if (!rising) return 0;
      const span: number = t1 - t0;
      if (!(span > 0)) return 0;
      return (readRise(t1, "left").rate - readRise(t0, "right").rate) / span;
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
      const zero: Vector = joins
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
        const mid = begin + seconds / 2;
        const node = heights[index] ? readNodeSegment(nodes.get(index)!, begin, mid) : null;
        /** Exact parabola `[place, rate, bend]` of the load over `[begin, begin + seconds]`. */
        const read = (): readonly [Vector, Vector, Vector] => {
          const [nodePlace, nodeRate] = node!;
          if (!inner) return [nodePlace, nodeRate, NONE];
          const spot = Cubic.locateCurvePiece(
            inner.times,
            mid,
            "right",
            inner.repeats?.count ?? 1,
          );
          if (spot.outside) return [nodePlace, nodeRate, NONE];
          const press = mass * speed * speed * tallOver(index, begin, cuts[part + 1]!);
          const u0: number =
            begin - Cubic.curveKnotSecond(inner.times, spot.piece, spot.pass);
          const { coefficients, width } = inner;
          const at0: number = 4 * (width * spot.piece);
          const at1: number = at0 + 4;
          const at2: number = at0 + 8;
          const toLoad = (raw: Vector): Vector => {
            const turn: Vector = frame.enter(raw);
            return { x: -turn.z / press, y: 0, z: turn.x / press };
          };
          const load0: Vector = toLoad({
            x: Cubic.cubicRate(coefficients, at0, u0),
            y: Cubic.cubicRate(coefficients, at1, u0),
            z: Cubic.cubicRate(coefficients, at2, u0),
          });
          const load1: Vector = toLoad({
            x: Cubic.cubicAcceleration(coefficients, at0, u0),
            y: Cubic.cubicAcceleration(coefficients, at1, u0),
            z: Cubic.cubicAcceleration(coefficients, at2, u0),
          });
          const load2: Vector = toLoad({
            x: 3 * coefficients[at0 + 3]!,
            y: 3 * coefficients[at1 + 3]!,
            z: 3 * coefficients[at2 + 3]!,
          });
          return [V.add(nodePlace, load0), V.add(nodeRate, load1), load2];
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
    begun: Vector,
    ended: Vector,
  ) {
    const varies: boolean = lifts.some((one) => one !== null);
    let led: typeof pieces = pieces;
    let written = solveMassLean(led, begun, ended);
    for (let round: number = 0; varies && round < AGAIN; ++round) {
      const before: typeof written = written;
      led = pieces.map((piece, index) => {
        const [lift, { load, seconds }] = [lifts[index]!, piece];
        if (!lift || !load) return piece;
        // The piece has one speed, so its load lies where that gives the acceleration over the true one. The force and the way from the load both change, so their product bends.
        const [one, middle, other]: readonly Vector[] = lift.changes.map((
          change,
          half,
        ) => {
          const at: number = (half * seconds) / 2;
          return V.scale(V.subtract(V.addScaled(lift.node[0], lift.node[1], at), before[index]!(at).place), change);
        });
        const bend: Vector = V.addScaled(V.add(one!, other!), middle!, -2);
        return {
          ...piece,
          load: [
            V.add(load[0], one!),
            V.addScaled(load[1], V.subtract(V.subtract(other!, one!), V.scale(bend, 2)), 1 / seconds),
            V.addScaled(load[2], bend, 2 / (seconds * seconds)),
          ],
        };
      });
      written = solveMassLean(led, begun, ended);
      let settled: boolean = true;
      for (let index: number = 0; index < pieces.length; ++index) {
        if (!lifts[index] || !pieces[index]!.load) continue;
        const { seconds } = pieces[index]!;
        if (
          V.distance(written[index]!(0).place, before[index]!(0).place) > close / 4 ||
          V.distance(written[index]!(seconds / 2).place, before[index]!(seconds / 2).place) > close / 4 ||
          V.distance(written[index]!(seconds).place, before[index]!(seconds).place) > close / 4
        ) {
          settled = false;
          break;
        }
      }
      if (settled) break;
    }
    return { led, written };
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
    const beside: number = Math.max(...[0, seconds].map((second) => V.distance(
      read(second).place,
      V.addScaled(V.addScaled(place, rate, second), bend, second * second + 2 / (speed * speed)),
    )));
    const minScale: number = lift
      ? Math.max(0.1, 1 + Math.min(0, ...lift.changes))
      : 1;
    return Math.min(COARSE, Math.sqrt((12 * READ * world.tolerance * minScale) / beside)) /
      speed;
  }

  /** How the mass goes over a load in a run. */
  function followLoads(
    own: readonly number[],
    nodes: ILoads,
    prepared = prepareLean(own, nodes),
  ): IWay {
    const [first, after]: readonly [number, number] = [
      own[0]!,
      own[own.length - 1]! + 1,
    ];
    const { pieces, owners, lifts } = prepared;
    const tail: IMassStretch = stretches[after - 1]!;
    const { speed } = pieces[pieces.length - 1]!;
    const known: IMassPoint | null = beginOf(first);
    const [begun, ended]: readonly [Vector, Vector] = [
      known
        ? level(known.place)
        : comeTo(first, readNode(nodes.get(first)!, stretches[first]!.begin)),
      terminal(),
    ];
    const { led, written } = followPieces(pieces, lifts, begun, ended);
    return owners.map((owner, piece) => ({
      ...owner,
      law: led[piece]!,
      read: written[piece]!,
      lift: lifts[piece]!,
    }));

    /**
     * A support at rest supplies the closing divergent component only where
     * motion has no stated continuation. A moving end asks for c + v / ω.
     * A stronger place-only row keeps its original boundary on that axis.
     *
     * @reference [Englsberger, section 5.3](https://mediatum.ub.tum.de/doc/1311519/1311519.pdf#page=68)
     */
    function terminal(): Vector {
      const stop: IMassPoint | null = stopOf(after);
      if (stop)
        return V.addScaled(level(stop.place), level(stop.rate), 1 / speed);
      const support: Vector = readNode(nodes.get(after - 1)!, tail.end);
      if (after !== stretches.length) return support;
      type Along = IMassWant["along"][number];
      if (!closing.some(({ along }: IMassWant): boolean =>
        along.some(({ rate }: Along): boolean => rate !== undefined),
      ))
        return support;
      const at: Vector = { ...support, y: heightAt(to) };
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
                    ? V.dot(direction, at)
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
      (closing.length > 0 && !closing.some(({ along }) => along.some(({ rate }) => rate !== undefined)))
    );
    // The load moves only as long as something later may be wrong by it.
    let until: number = known ? since + AHEAD / pace : -Infinity;
    /** What the mass has to go along each direction, at a second or, without one, by its first speed. */
    const wished: (Pick<ILoadAsk, "x" | "z" | "miss" | "rank"> & { readonly second: number | null })[] = [];
    // First comes the speed at the begin, then the places that the supports bear, and at last what they cannot give in any time.
    const ask = (
      missing: Vector,
      second: number | null,
      along: readonly Vector[],
      isBorne: boolean,
    ): void => {
      for (const { x, z } of along)
        wished.push({ x, z, second, miss: missing.x * x + missing.z * z, rank: isBorne ? (second === null ? 0 : 1) : 2 });
    };
    if (known) {
      const miss = V.scale(V.subtract(level(known.rate), way[0]!.read(0).rate), 1 / pace);
      const capture = V.addScaled(level(known.place), level(known.rate), 1 / pace);
      const outside = V.subtract(capture, place(first, since, "right", capture, "wished"));
      const distance = V.length(outside);
      // Only the component beyond the support boundary can yield to a reachable
      // destination. The entry velocity along the boundary still has priority.
      if (distance <= close) ask(miss, null, LEVEL, true);
      else {
        const normal = V.scale(outside, 1 / distance);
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
      while (owner <= final && second > stretches[owner]!.end + near) ++owner;
      if (owner > final) break;
      const index = owner;
      if (stretches[index]!.begin >= second) continue;
      const next: number = index + 1;
      const meets: boolean = next <= final &&
        Math.abs(stretches[index]!.end - second) <= near;
      // What joins at a landing moves the common centre, so its place says nothing before.
      if (meets && !heights[index] && stretches[next]!.joins.length) continue;
      while (firstPiece < way.length && way[firstPiece]!.stretch < index) ++firstPiece;
      afterPiece = Math.max(firstPiece, afterPiece);
      while (afterPiece < way.length && way[afterPiece]!.stretch === index) ++afterPiece;
      const there = readWay(way, second, "left", firstPiece, afterPiece).place;
      if (stop && Math.abs(second - over) <= near) {
        ask(V.subtract(level(stop.place), there), second, LEVEL, true);
        continue;
      }
      const along: readonly Vector[] = directionsAt(second);
      const missing: Vector = V.subtract(place, there);
      const pulled: Vector = along.reduce(
        (sum, one) => V.addScaled(sum, one, V.dot(missing, one)),
        there,
      );
      const changes: boolean = meets &&
        heights[next]! > 0 &&
        !stretches[next]!.joins.length;
      // Where contacts come or go it is enough that those on one side bear it. Its speed takes it over the others.
      const regions: readonly (Region | null)[] = [
        ...(heights[index] ? [regionOf(index, second, "left")] : changes ? [] : [null]),
        ...(changes ? [regionOf(next, second, "right")] : []),
      ];
      // Along one direction alone the supports may bear it anywhere aside of its way.
      const borne: Vector = nearestOf(
        pulled,
        regions.map((region) =>
          along.length > 1
            ? clampBy(pulled, [region], "wished")
            : clampAlong(pulled, along[0]!, region),
        ),
      );
      const out: Vector = V.subtract(pulled, borne);
      const short: Vector = V.subtract(borne, there);
      const isBorne: boolean = V.length(out) <= world.tolerance;
      // A wish that nothing bears asks for no more than its supports give. A mass that is farther out already goes along their border alone.
      if (isBorne || V.dot(short, out) >= 0) ask(short, second, along, isBorne);
      else if (along.length > 1)
        ask(short, second, [V.scale({ x: -out.z, y: 0, z: out.x }, 1 / V.length(out))], true);
    }
    if (wished.every(({ miss }) => Math.abs(miss) <= world.tolerance))
      return null;
    for (const { miss, second } of wished)
      if (second !== null && Math.abs(miss) > world.tolerance)
        until = Math.max(until, second + TAKEN / pace);

    // Between two nodes that are far from each other more of them may move.
    const moving: { readonly sides: ILevelSide[]; readonly phase: number; time: number }[] = [];
    const spans: ISpan[] = [];
    const parted: Map<number, IParted[]> = new Map();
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
        partLoads(laid.get(index)!, until, STEP / speedOf(index))
      ) {
        const before: IParted | undefined = nodes.length
          ? undefined
          : parted.get(index - 1)?.slice(-1)[0];
        const goesOn: boolean = !joins.length &&
          before !== undefined &&
          before.node >= 0 &&
          V.distance(before.place, place) <= close;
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
          const nodeSide: AutoMovieCompilerSide = second === over ? "left" : "right";
          for (
            const { x, z, most } of
            regionOf(index, second, nodeSide)?.whole.sides ??
            []
          )
            moving[node]!.sides.push({ x, z, most: most - x * place.x - z * place.z });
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
    const baseline: IWay = rising ? followLoads(own, refined, prepared) : way;
    let span: number = 0;
    const intervals: solveLeanGains.IInterval[] = prepared.owners.map(({ begin }, index) => {
      const piece = prepared.pieces[index]!;
      const middle: number = begin + piece.seconds / 2;
      while (span + 1 < spans.length && spans[span + 1]!.begin <= middle)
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
    const gains: readonly number[][] = solveLeanGains({
      intervals,
      moving,
      wished,
      since,
      over,
      pace,
      near,
      close,
      closes,
      felt: FELT,
      again: AGAIN,
      faint: FAINT,
    });
    const whole: number = moving.reduce((sum, { time }) => sum + time, 0);
    const offset = (second: number | null): Vector => baseline === way
      ? NONE
      : second === null
        ? V.scale(
            V.subtract(way[0]!.read(0).rate, baseline[0]!.read(0).rate),
            1 / pace,
          )
        : V.subtract(
            readWay(way, second, "left").place,
            readWay(baseline, second, "left").place,
          );
    const shifts = shift(
      moving.map(({ sides, time }) => ({ sides, share: time / whole })),
      // Half of the tolerance is left to the cubics between the knots, and no first speed is seen below a hundredth of it.
      wished.map(({ x, z, miss, rank, second }, row) => ({
        x, z, miss: miss + V.dot(offset(second), { x, y: 0, z }), rank, gains: gains[row]!, ...(second === null
          ? { spare: world.tolerance / 100, weight: BEGUN }
          : { spare: world.tolerance / 2, weight: MET }),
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
  }

  /** The level directions along which the mass is wanted somewhere at a second. Two that differ leave no place open. */
  function directionsAt(second: number): readonly Vector[] {
    const [along, ...others]: readonly Vector[] = (bySecond.get(second) ?? [])
      .flatMap((one) => one.along)
      .map(({ direction }) => level(direction))
      .filter((one) => V.length(one) > 0)
      .map((one) => V.scale(one, 1 / V.length(one)));
    return !along || others.some((one) => Math.abs(V.dot(one, along)) < 1 - SAME)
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
  function comeTo(first: number, load: Vector): Vector {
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
        { place: V.addScaled(point.place, point.rate, before), rate: point.rate };
      if (index > 0 && stretch.joins.length > 0)
        point = joinMass(stretch, point, frame);
    }
    return level(
      V.addScaled(point.place, V.subtract(load, point.place), share * share),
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
        [...nodes, ...(inner ? (turns[index] ??= listCurveKnots(inner, begin + near, until - near)) : [])].filter(
          (second) => second > begin + near && second < until - near,
        ),
        near,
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
    const placed: Map<number, (readonly [number, Vector])[]> = new Map();
    for (const index of own) {
      if (!heights[index]) continue;
      const { begin, end: until } = stretches[index]!;
      const before = heights[index - 1] && index > first
        ? placed.get(index - 1)
        : undefined;
      const nodes: (readonly [number, Vector])[] = [
        [
          begin,
          before && takes(index, begin, "right", joined(index, before[before.length - 1]![1]))
            ? joined(index, before[before.length - 1]![1])
            : index === first && known
              ? place(index, begin, "right", level(known.place), "wished")
              : place(index, begin, "right", lineAt(begin), "inner"),
        ],
      ];
      for (let line = firstNode(lines, begin + near); line < lines.length; ++line) {
        const [second, wanted] = lines[line]!;
        if (second >= until - near) break;
        if (second > begin + near)
          nodes.push([second, place(index, second, "right", wanted, "wished")]);
      }
      nodes.push([until, endOf(index, until)]);
      placed.set(index, nodes);
    }
    return placed;

    function endOf(index: number, second: number): Vector {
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
      const shared: Vector = clampBy(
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
  function standingPlace(index: number, second: number): Vector | null {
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
    return (next > 1 && second - lines[next - 1]![0] <= near) ||
      (next < lines.length && Math.abs(lines[next]![0] - second) <= near);
  }

  /** The load of a stretch with more mass, from that of the mass before. */
  function joined(index: number, load: Vector): Vector {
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
    at: Vector,
  ): boolean {
    const region: Region | null = regionOf(index, second, side);
    return !region ||
      measureRegionReserve(region.whole, at, close).reserve >= -close;
  }

  function place(
    index: number,
    second: number,
    side: AutoMovieCompilerSide,
    at: Vector,
    rule: Parameters<typeof clampMassPlace>[2],
  ): Vector {
    return clampBy(at, [regionOf(index, second, side)], rule);
  }

  function clampBy(
    at: Vector,
    regions: readonly (Region | null)[],
    rule: Parameters<typeof clampMassPlace>[2],
  ): Vector {
    const { x, z } = clampMassPlace(
      at,
      regions.flatMap((one) => one ?? []),
      rule,
      close,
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
    at: Vector,
  ): Region | null {
    const stretch: IMassStretch = stretches[index]!;
    const pushes: readonly IMassBurden[] = burdens(second, side, at);
    const outline = (habit: boolean, turning: Vector) =>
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
      );
    const { y }: Vector = frame.enter(
      readInnerRate(stretch.source.inner, second, side),
    );
    let turning: Vector = { x: 0, y, z: 0 };
    let whole = outline(false, turning);
    if (!whole && y !== 0) {
      turning = NONE;
      whole = outline(false, turning);
    }
    return whole && {
      whole,
      habit: stretch.source.contacts.some(({ at: { habit } }) => habit) ? outline(true, turning) : null,
    };
  }

  /** How fast a mass over a stretch runs away from its load. */
  function speedOf(index: number): number {
    const { begin, end: until } = stretches[index]!;
    return speeds[index] ??= speedOver(index, begin, until);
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
    const [first, middle, last]: readonly number[] = [
      readRise(begin, "right").rate, readRise(begin + time / 2, "right").rate, readRise(until, "left").rate,
    ];
    const change = (second: number, lifted: number): number =>
      Math.max(0, fall + lifted) / (tallOver(index, second, second) *
        speed *
        speed) -
        1;
    return [
      change(begin, (4 * middle! - 3 * first! - last!) / time),
      change(begin + time / 2, (last! - first!) / time),
      change(until, (3 * last! - 4 * middle! + first!) / time),
    ];
  }

  /** How high the mass is over the ground of a stretch in the middle between two seconds. */
  function tallOver(index: number, begin: number, until: number): number {
    const mean: number = heights[index]!;
    const lift = platforms[index];
    if (!rising && !lift) return mean;
    const { begin: from, end: to } = stretches[index]!;
    const mid = (begin + until) / 2;
    const tall = mean + (rising ? readRise(mid, "left").height : heightAt(mid)) -
      heightAt((from + to) / 2) - (lift?.read(mid, "left") ?? 0);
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
    // reuse liftCuts. Merge near neighbours only inside their own stretch.
    orderedRise ??= [...rising.seconds].sort((a, b) => a - b);
    const knots: number[] = [begin];
    while (nextRise < orderedRise.length && orderedRise[nextRise]! < until) {
      const second = orderedRise[nextRise++]!;
      if (second - knots[knots.length - 1]! > near) knots.push(second);
    }
    if (until - knots[knots.length - 1]! > near) knots.push(until);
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
      const midRate: number = readRise(since + dt / 2, "right").rate;
      const a0: number = (4 * midRate - 3 * one.rate - other.rate) / dt;
      const a1: number = (3 * other.rate - 4 * midRate + one.rate) / dt;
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

/** The nodes of the load in each stretch that has supports. It goes straight between them. */
type ILoads = ReadonlyMap<number, readonly (readonly [second: number, place: Vector])[]>;

/** The movement over a run, piece by piece. */
type IWay = readonly {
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
  readonly node: readonly [place: Vector, rate: Vector];
  readonly changes: readonly number[];
}

/** A node of a load, and which one of those that move it is, or -1. */
interface IParted {
  readonly second: number;
  readonly place: Vector;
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
  nodes: readonly (readonly [second: number, place: Vector])[],
  until: number,
  step: number,
): readonly (readonly [second: number, place: Vector])[] {
  return nodes.flatMap(([second, place], index) => {
    const [ahead, next] = nodes[index + 1] ?? [second, place];
    const most: number = Math.min(ahead, until);
    const count: number = Math.max(0, Math.ceil((most - second) / step));
    const inner = Array.from({ length: count }, (
      _,
      part,
    ): readonly [number, Vector] => {
      const share: number = ((most - second) * (part + 1)) / (count * (ahead - second));
      return [second + share * (ahead - second), V.addScaled(place, V.subtract(next, place), share)];
    });
    // The last one is the next node itself, or stands where nothing behind it moves any more.
    return [[second, place] as const, ...(ahead > until ? inner : inner.slice(0, -1))];
  });
}

/** Bring a place along a direction to where a region reaches in it. */
function clampAlong(
  place: Vector,
  along: Vector,
  region: Region | null,
): Vector {
  const reaches: readonly number[] = (region?.whole.corners ?? []).map(
    ({ x, z }) => x * along.x + z * along.z,
  );
  if (reaches.length === 0) return place;
  const at: number = V.dot(place, along);
  return V.addScaled(
    place,
    along,
    Math.min(Math.max(at, Math.min(...reaches)), Math.max(...reaches)) - at,
  );
}

/** First node at or after a second, or the number of nodes. */
function firstNode(nodes: readonly (readonly [number, Vector])[], second: number): number {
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
  nodes: readonly (readonly [second: number, place: Vector])[],
  second: number,
): Vector {
  const index = firstNode(nodes, second);
  const next = index === nodes.length ? 1 : Math.max(1, index);
  const [since, before] = nodes[next - 1]!;
  const [until, after] = nodes[next]!;
  return V.addScaled(
    before,
    V.subtract(after, before),
    (second - since) / (until - since),
  );
}

/** Value at `begin` and constant slope of the linear node segment spanning `mid`. */
function readNodeSegment(
  nodes: readonly (readonly [second: number, place: Vector])[],
  begin: number,
  mid: number,
): readonly [place: Vector, rate: Vector] {
  const next = Math.min(nodes.length - 1, Math.max(1, firstNode(nodes, mid)));
  const [since, before] = nodes[next - 1]!;
  const [until, after] = nodes[next]!;
  const span: number = until - since;
  if (!(span > 0)) return [before, NONE];
  const rate: Vector = V.scale(V.subtract(after, before), 1 / span);
  return [V.addScaled(before, rate, begin - since), rate];
}
