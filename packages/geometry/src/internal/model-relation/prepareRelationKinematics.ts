import type {
  IAutoMovieModelProducts,
  IAutoMovieModelReader,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import type { ILinePose } from "../model-lines/ILinePose";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import { compose } from "../rigid-transforms/transform/compose";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationKinematics } from "./IRelationKinematics";
import type { IRelationThing } from "./IRelationThing";

/** Parts of the travel of one coordinate at whose borders it is read. */
const PARTS: number = 8;

/** Degrees of a turn that has no end. */
const CIRCLE: readonly [number, number] = [0, 360];

/** Degrees to radians conversion factor. */
const DEG_TO_RAD: number = Math.PI / 180;

/** Full circle in radians. */
const TWO_PI: number = 2 * Math.PI;

/** Conservative angular margin (rad) for stationary-point containment tests. */
const ANGLE_MARGIN: number = 1e-11;

/** Maximum number of single-driver poses cached within one `checkModelRelations` call. */
const MAX_SINGLE_DRIVER_POSES: number = 256;

/** Axis-aligned bounding box in 3D metres. */
interface IBox {
  readonly minX: number;
  readonly maxX: number;
  readonly minY: number;
  readonly maxY: number;
  readonly minZ: number;
  readonly maxZ: number;
}

/** One elementary world-space axis motion belonging to a joint. */
interface IWorldAxis {
  readonly jointId: string;
  readonly axisIndex: number;
  readonly unit: "m" | "deg";
  /** World translation vector (for `"m"`) or unit rotation axis (for `"deg"`). */
  readonly vector: IAutoMovieVector3;
  /** World rotation pivot (used for `"deg"`). */
  readonly pivot: IAutoMovieVector3;
  /** Default `[lo, hi]` covering rest + ends + inner (`range ?? [0, 360]`). */
  readonly fullRange: readonly [number, number];
}

/** Right-handed orthonormal frame for directional swept-interval checks. */
interface IBasis {
  readonly u0: IAutoMovieVector3;
  readonly u1: IAutoMovieVector3;
  readonly u2: IAutoMovieVector3;
}

/** Precomputed full-travel swept boxes for one thing (cached per `checkModelRelations` call). */
interface IThingSweep {
  readonly thingBox: IBox;
  readonly bodyCoreBoxes: readonly IBox[];
  readonly bodyRadii: readonly number[];
}

/**
 * Prepare world-space joint axes, certified swept-motion bounds and a call-scoped
 * pose cache for {@link checkModelRelations}.
 */
export function prepareRelationKinematics(
  record: IModelRecord,
  state: (input: IAutoMovieModelReader.IState) => IAutoMovieModelReader.IState,
  pose: (state: IAutoMovieModelReader.IState) => ILinePose,
): IRelationKinematics {
  const jointById: Map<string, IAutoMovieModelProducts.IJoint> = new Map(
    record.joints.map((joint) => [joint.id, joint]),
  );
  const lawsById: Map<string, NonNullable<IModelRecord["laws"]>[number]> =
    new Map((record.laws ?? []).map((law) => [law.id, law]));

  // Precompute world rest frames and elementary axes per joint (matching poseModel.ts).
  const restFrames: Map<string, IAutoMovieTransform> = new Map();
  const jointAxes: Map<string, readonly IWorldAxis[]> = new Map();
  for (const joint of record.joints) {
    const frame: IAutoMovieTransform = joint.parent
      ? compose(restFrames.get(joint.parent)!, joint.rest)
      : joint.rest;
    restFrames.set(joint.id, frame);
    const axes: IWorldAxis[] = [];
    for (const [axisIndex, axis] of joint.axes.entries()) {
      const worldDir: IAutoMovieVector3 =
        AutoMovieGeometryQuaternion.rotateVector(frame.rotation, axis.direction);
      const [rLo, rHi]: readonly [number, number] = axis.range ?? CIRCLE;
      const fullRange: readonly [number, number] = [
        Math.min(0, rLo, rHi),
        Math.max(0, rLo, rHi),
      ];
      if (axis.unit === "deg") {
        const len: number = vectorLength(worldDir);
        if (len === 0 || !Number.isFinite(len)) continue;
        axes.push({
          jointId: joint.id,
          axisIndex,
          unit: "deg",
          vector: {
            x: worldDir.x / len,
            y: worldDir.y / len,
            z: worldDir.z / len,
          },
          pivot: frame.translation,
          fullRange,
        });
      } else {
        axes.push({
          jointId: joint.id,
          axisIndex,
          unit: "m",
          vector: worldDir,
          pivot: frame.translation,
          fullRange,
        });
      }
    }
    jointAxes.set(joint.id, axes);
  }

  // Precompute transitive root leaders for every joint ID.
  const leaderCache: Map<string, readonly string[]> = new Map();
  function leaders(id: string): readonly string[] {
    const cached: readonly string[] | undefined = leaderCache.get(id);
    if (cached) return cached;
    const law = lawsById.get(id);
    const resolved: readonly string[] = law
      ? lawLeaders(law).flatMap(leaders)
      : [id];
    leaderCache.set(id, resolved);
    return resolved;
  }

  // Precompute which root leaders each law depends on (for law-safety & unconditional checks).
  const lawAffectedLeaders: Map<string, Set<string>> = new Map();
  const allLawLeaders: Set<string> = new Set();
  for (const law of record.laws ?? []) {
    const depSet: Set<string> = new Set(leaders(law.id));
    lawAffectedLeaders.set(law.id, depSet);
    for (const dep of depSet) allLawLeaders.add(dep);
  }

  // Topological order of laws (matching modelState.ts).
  const lawOrder: string[] = [];
  const lawVisited: Set<string> = new Set();
  function visitLaw(id: string): void {
    if (lawVisited.has(id)) return;
    lawVisited.add(id);
    const law = lawsById.get(id);
    if (!law) return;
    for (const leader of lawLeaders(law)) visitLaw(leader);
    lawOrder.push(id);
  }
  for (const law of record.laws ?? []) visitLaw(law.id);

  // Call-scoped lazy caches (never module-level).
  let cachedRestState: IAutoMovieModelReader.IState | undefined;
  let cachedRestPose: ILinePose | undefined;
  const singleDriverPoses: Map<string, ILinePose> = new Map();
  const fullSweepCache: WeakMap<IRelationThing, IThingSweep | null> =
    new WeakMap();
  const driverCache: Map<string, IRelationKinematics.IDriver> = new Map();

  function ensureRest(): IAutoMovieModelReader.IState {
    if (!cachedRestState) cachedRestState = state({});
    return cachedRestState;
  }

  function poseOf(at: IAutoMovieModelReader.IState): ILinePose {
    let nonZeroId: string | null = null;
    let nonZeroRow: readonly number[] | null = null;
    let nonZeroCount: number = 0;
    for (const [id, row] of Object.entries(at)) {
      if (row.some((value) => value !== 0)) {
        ++nonZeroCount;
        if (nonZeroCount === 1) {
          nonZeroId = id;
          nonZeroRow = row;
        }
      }
    }
    if (nonZeroCount === 0) {
      const rest: IAutoMovieModelReader.IState = ensureRest();
      if (!cachedRestPose) cachedRestPose = pose(rest);
      return cachedRestPose;
    }
    if (nonZeroCount === 1 && nonZeroId !== null && nonZeroRow !== null) {
      const key: string = `${nonZeroId}\0${nonZeroRow.join(",")}`;
      const hit: ILinePose | undefined = singleDriverPoses.get(key);
      if (hit) return hit;
      const computed: ILinePose = pose(state(at));
      if (singleDriverPoses.size < MAX_SINGLE_DRIVER_POSES)
        singleDriverPoses.set(key, computed);
      return computed;
    }
    return pose(state(at));
  }

  function buildDriver(id: string): IRelationKinematics.IDriver {
    const cached: IRelationKinematics.IDriver | undefined = driverCache.get(id);
    if (cached) return cached;
    const { axes } = jointById.get(id)!;
    let rows: readonly number[][] = [[]];
    const endIntervals: [number, number][] = [];
    const fullIntervals: [number, number][] = [];
    const innerRows: (readonly number[])[] = [];
    for (const [index, { range }] of axes.entries()) {
      const [least, most]: readonly [number, number] = range ?? CIRCLE;
      for (let part: number = 1; part < PARTS && most > least; ++part)
        innerRows.push(
          axes.map((_, axis) =>
            axis === index ? least + ((most - least) * part) / PARTS : 0,
          ),
        );
      const ends: readonly number[] = [...new Set([0, ...(range ?? [])])];
      rows = rows.flatMap((row) => ends.map((end) => [...row, end]));
      let eLo: number = 0;
      let eHi: number = 0;
      for (const end of ends) {
        if (end < eLo) eLo = end;
        if (end > eHi) eHi = end;
      }
      endIntervals.push([eLo, eHi]);
      fullIntervals.push([
        Math.min(0, eLo, least, most),
        Math.max(0, eHi, least, most),
      ]);
    }
    const driver: IRelationKinematics.IDriver = {
      id,
      rows,
      endIntervals,
      fullIntervals,
      innerRows,
    };
    driverCache.set(id, driver);
    return driver;
  }

  function collectDrivers(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IRelationKinematics.IDriver[] {
    const chains: readonly (readonly string[])[] = [
      ...first.bodies.map((body) => body.joints),
      ...(second ? second.bodies.map((body) => body.joints) : [[]]),
    ];
    const driverIds: Set<string> = new Set();
    for (const id of new Set(chains.flat()))
      if (!chains.every((chain) => chain.includes(id)))
        for (const leader of leaders(id)) driverIds.add(leader);
    const result: IRelationKinematics.IDriver[] = [];
    for (const id of driverIds) result.push(buildDriver(id));
    return result;
  }

  function canPrune(drivers: readonly IRelationKinematics.IDriver[]): boolean {
    for (const driver of drivers) {
      for (const [lo, hi] of driver.fullIntervals)
        if (!Number.isFinite(lo) || !Number.isFinite(hi)) return false;
    }
    if (!lawsById.size) return true;
    const driverSet: Set<string> = new Set(drivers.map(({ id }) => id));
    const driverMap: Map<string, IRelationKinematics.IDriver> = new Map(
      drivers.map((driver) => [driver.id, driver]),
    );
    // Check whether any law depends on any active driver.
    const intervals: Map<string, readonly [number, number]> = new Map();
    for (const lawId of lawOrder) {
      const deps: Set<string> = lawAffectedLeaders.get(lawId)!;
      let touched: boolean = false;
      for (const dep of deps) {
        if (driverSet.has(dep)) {
          touched = true;
          break;
        }
      }
      if (!touched) continue;
      const law = lawsById.get(lawId)!;
      // Only certify pure additive ratio laws (no tables, no products) whose follower range encloses all outputs.
      let sumLo: number = 0;
      let sumHi: number = 0;
      for (const term of law.terms) {
        if (term.type !== "ratio" || term.times !== undefined) return false;
        const { ratio } = term;
        if (!Number.isFinite(ratio)) return false;
        const leaderInterval: readonly [number, number] =
          intervals.get(term.id) ??
          driverMap.get(term.id)?.fullIntervals[0] ??
          [0, 0];
        const a: number = leaderInterval[0] * ratio;
        const b: number = leaderInterval[1] * ratio;
        if (!Number.isFinite(a) || !Number.isFinite(b)) return false;
        const lo: number = Math.min(a, b);
        const hi: number = Math.max(a, b);
        const err: number =
          16 * Number.EPSILON * (Math.abs(lo) + Math.abs(hi) + 1);
        sumLo += lo - err;
        sumHi += hi + err;
      }
      if (!Number.isFinite(sumLo) || !Number.isFinite(sumHi)) return false;
      const followerJoint = jointById.get(lawId);
      const range = followerJoint?.axes[0]?.range;
      if (range && (sumLo < range[0] || sumHi > range[1])) return false;
      intervals.set(lawId, [sumLo, sumHi]);
    }
    return true;
  }

  /**
   * Build the certified `[lo, hi]` interval map for every joint coordinate
   * given the current partial driver assignment.
   */
  function resolveJointIntervals(
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): Map<string, readonly (readonly [number, number])[]> | null {
    const rest: IAutoMovieModelReader.IState = ensureRest();
    const map: Map<string, readonly (readonly [number, number])[]> = new Map();
    for (const driver of drivers) {
      const fixed: readonly number[] | undefined = assigned.get(driver.id);
      if (fixed) map.set(driver.id, fixed.map((v) => [v, v] as const));
      else
        map.set(
          driver.id,
          includeInner ? driver.fullIntervals : driver.endIntervals,
        );
    }
    if (lawsById.size) {
      const driverSet: Set<string> = new Set(drivers.map(({ id }) => id));
      for (const lawId of lawOrder) {
        const deps: Set<string> = lawAffectedLeaders.get(lawId)!;
        let touched: boolean = false;
        for (const dep of deps) {
          if (driverSet.has(dep)) {
            touched = true;
            break;
          }
        }
        if (!touched) continue;
        const law = lawsById.get(lawId)!;
        let sumLo: number = 0;
        let sumHi: number = 0;
        for (const term of law.terms) {
          if (term.type !== "ratio" || term.times !== undefined) return null;
          const leaderRow = map.get(term.id);
          const restVal: number = rest[term.id]?.[0] ?? 0;
          const [lLo, lHi]: readonly [number, number] = leaderRow
            ? leaderRow[0]!
            : [restVal, restVal];
          const a: number = lLo * term.ratio;
          const b: number = lHi * term.ratio;
          if (!Number.isFinite(a) || !Number.isFinite(b)) return null;
          const lo: number = Math.min(a, b);
          const hi: number = Math.max(a, b);
          const err: number =
            16 * Number.EPSILON * (Math.abs(lo) + Math.abs(hi) + 1);
          sumLo += lo - err;
          sumHi += hi + err;
        }
        if (!Number.isFinite(sumLo) || !Number.isFinite(sumHi)) return null;
        map.set(lawId, [[sumLo, sumHi]]);
      }
    }
    return map;
  }

  /**
   * Compute or fetch the unconditional full-travel swept AABB of a thing
   * (valid whenever `record.laws` does not affect any joint carrying the thing
   * and every carrying joint rests at zero).
   */
  function getFullSweep(thing: IRelationThing): IThingSweep | null {
    if (fullSweepCache.has(thing)) return fullSweepCache.get(thing)!;
    const sweep: IThingSweep | null = computeFullSweep(thing);
    fullSweepCache.set(thing, sweep);
    return sweep;
  }

  function computeFullSweep(thing: IRelationThing): IThingSweep | null {
    if (!thing.bodies.length) return null;
    const rest: IAutoMovieModelReader.IState = ensureRest();
    const bodyCoreBoxes: IBox[] = [];
    const bodyRadii: number[] = [];
    let thingBox: IBox | null = null;
    for (const body of thing.bodies) {
      if (!isBodyEnvelopeSupported(body)) return null;
      // Only cache unconditionally when no joint in body.joints participates in a law
      // (neither as follower nor as leader) and all joints rest at 0.
      for (const jId of body.joints) {
        if (lawsById.has(jId) || allLawLeaders.has(jId)) return null;
        const restRow = rest[jId];
        if (restRow && restRow.some((v) => v !== 0)) return null;
      }
      const coreBox: IBox | null = sweepBodyBox(
        body,
        jointAxes,
        (jointId, axisIndex) =>
          jointAxes.get(jointId)?.[axisIndex]?.fullRange ?? [0, 0],
        null,
      );
      if (!coreBox) return null;
      bodyCoreBoxes.push(coreBox);
      bodyRadii.push(body.radius);
      const grown: IBox = growBox(coreBox, body.radius);
      thingBox = thingBox ? unionBox(thingBox, grown) : grown;
    }
    return thingBox ? { thingBox, bodyCoreBoxes, bodyRadii } : null;
  }

  function fullSweptApart(
    first: IRelationThing,
    second: IRelationThing,
  ): number {
    const sweepA: IThingSweep | null = getFullSweep(first);
    const sweepB: IThingSweep | null = getFullSweep(second);
    if (!sweepA || !sweepB) return -Infinity;
    const coarse: number = boxDistanceLowerBound(
      sweepA.thingBox,
      sweepB.thingBox,
      0,
    );
    if (coarse > 0) return coarse;
    // Check body-pair swept boxes (handles non-convex multi-body shapes such as L-shaped piano keys).
    let least: number = Infinity;
    for (let i: number = 0; i < sweepA.bodyCoreBoxes.length; ++i) {
      const boxA: IBox = sweepA.bodyCoreBoxes[i]!;
      const radA: number = sweepA.bodyRadii[i]!;
      for (let j: number = 0; j < sweepB.bodyCoreBoxes.length; ++j) {
        const gap: number = boxDistanceLowerBound(
          boxA,
          sweepB.bodyCoreBoxes[j]!,
          radA + sweepB.bodyRadii[j]!,
        );
        if (gap <= 0) return -Infinity;
        if (gap < least) least = gap;
      }
    }
    return Number.isFinite(least) ? least : -Infinity;
  }

  function apartLowerBound(
    first: IRelationThing,
    second: IRelationThing,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number {
    if (!first.bodies.length || !second.bodies.length) return -Infinity;
    const intervals = resolveJointIntervals(drivers, assigned, includeInner);
    if (!intervals) return -Infinity;
    const rest: IAutoMovieModelReader.IState = ensureRest();
    const readInterval = (
      jointId: string,
      axisIndex: number,
    ): readonly [number, number] => {
      const entry = intervals.get(jointId);
      if (entry) return entry[axisIndex] ?? [0, 0];
      const v: number = rest[jointId]?.[axisIndex] ?? 0;
      return [v, v];
    };

    // 1. World-space body-pair swept AABB check.
    const worldGap: number = evaluatePairBound(
      first,
      second,
      jointAxes,
      readInterval,
      null,
    );
    if (worldGap > 0) return worldGap;

    // 2. If world AABBs overlap, try directional frames aligned with distinct
    //    revolute hinge axes (invariant projection along shared parallel hinges!)
    //    and the rest centroid separation direction.
    const candidates: IAutoMovieVector3[] = collectSeparatingCandidates(
      first,
      second,
      jointAxes,
    );
    let best: number = -Infinity;
    for (const direction of candidates) {
      const basis: IBasis | null = orthonormalBasis(direction);
      if (!basis) continue;
      const gap: number = evaluatePairBound(
        first,
        second,
        jointAxes,
        readInterval,
        basis,
      );
      if (gap > best) best = gap;
    }
    return best;
  }

  function aboveLowerBound(
    thing: IRelationThing,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number {
    if (!thing.bodies.length) return -Infinity;
    const intervals = resolveJointIntervals(drivers, assigned, includeInner);
    if (!intervals) return -Infinity;
    const rest: IAutoMovieModelReader.IState = ensureRest();
    const readInterval = (
      jointId: string,
      axisIndex: number,
    ): readonly [number, number] => {
      const entry = intervals.get(jointId);
      if (entry) return entry[axisIndex] ?? [0, 0];
      const v: number = rest[jointId]?.[axisIndex] ?? 0;
      return [v, v];
    };
    let minHeight: number = Infinity;
    for (const body of thing.bodies) {
      if (!isBodyEnvelopeSupported(body)) return -Infinity;
      const coreBox: IBox | null = sweepBodyBox(
        body,
        jointAxes,
        readInterval,
        null,
      );
      if (!coreBox) return -Infinity;
      const err: number =
        16 *
        Number.EPSILON *
        (Math.abs(coreBox.minY) + Math.abs(body.radius) + 1);
      const low: number = coreBox.minY - body.radius - err;
      if (!Number.isFinite(low)) return -Infinity;
      if (low < minHeight) minHeight = low;
    }
    return Number.isFinite(minHeight) ? minHeight : -Infinity;
  }

  return {
    ensureRest,
    poseOf,
    collectDrivers,
    canPrune,
    fullSweptApart,
    apartLowerBound,
    aboveLowerBound,
  };
}

/**
 * Guard against degenerate bodies or site carriers whose `rides` joint is outside
 * `body.joints` (see `poseModel.ts` `moveSite` fallback to `moveBase`).
 */
function isBodyEnvelopeSupported(body: IRelationBody): boolean {
  if (!body.points.length || !Number.isFinite(body.radius) || body.radius < 0)
    return false;
  if (
    body.carrier.type === "site" &&
    body.carrier.rest.rides !== undefined &&
    !body.joints.includes(body.carrier.rest.rides)
  )
    return false;
  return true;
}

/**
 * Evaluate the certified lower bound on separation between `first` and `second`
 * in either world coordinates (`basis === null`) or a rotated orthonormal frame.
 */
function evaluatePairBound(
  first: IRelationThing,
  second: IRelationThing,
  jointAxes: ReadonlyMap<string, readonly IWorldAxis[]>,
  readInterval: (jointId: string, axisIndex: number) => readonly [number, number],
  basis: IBasis | null,
): number {
  const boxesA: IBox[] = [];
  for (const body of first.bodies) {
    if (!isBodyEnvelopeSupported(body)) return -Infinity;
    const box: IBox | null = sweepBodyBox(body, jointAxes, readInterval, basis);
    if (!box) return -Infinity;
    boxesA.push(box);
  }
  const boxesB: IBox[] = [];
  for (const body of second.bodies) {
    if (!isBodyEnvelopeSupported(body)) return -Infinity;
    const box: IBox | null = sweepBodyBox(body, jointAxes, readInterval, basis);
    if (!box) return -Infinity;
    boxesB.push(box);
  }
  let least: number = Infinity;
  for (let i: number = 0; i < boxesA.length; ++i) {
    const boxA: IBox = boxesA[i]!;
    const radA: number = first.bodies[i]!.radius;
    for (let j: number = 0; j < boxesB.length; ++j) {
      const gap: number = boxDistanceLowerBound(
        boxA,
        boxesB[j]!,
        radA + second.bodies[j]!.radius,
      );
      if (gap <= 0) return -Infinity;
      if (gap < least) least = gap;
    }
  }
  return Number.isFinite(least) ? least : -Infinity;
}

/**
 * Collect up to a small bounded set of candidate separating directions:
 * distinct revolute hinge axes of `first` and `second` (along which rotations
 * preserve projection identically!) plus the rest centroid separation vector.
 */
function collectSeparatingCandidates(
  first: IRelationThing,
  second: IRelationThing,
  jointAxes: ReadonlyMap<string, readonly IWorldAxis[]>,
): IAutoMovieVector3[] {
  const directions: IAutoMovieVector3[] = [];
  const seenJoints: Set<string> = new Set();
  const addDirection = (dir: IAutoMovieVector3): void => {
    const len: number = vectorLength(dir);
    if (len <= 0 || !Number.isFinite(len)) return;
    const u: IAutoMovieVector3 = {
      x: dir.x / len,
      y: dir.y / len,
      z: dir.z / len,
    };
    // Skip directions already aligned with world axes (checked by world AABB) or prior candidates.
    if (
      Math.abs(u.x) > 1 - 1e-6 ||
      Math.abs(u.y) > 1 - 1e-6 ||
      Math.abs(u.z) > 1 - 1e-6
    )
      return;
    for (const existing of directions)
      if (Math.abs(dot(existing, u)) > 1 - 1e-5) return;
    if (directions.length < 6) directions.push(u);
  };
  for (const thing of [first, second]) {
    for (const body of thing.bodies) {
      for (const jointId of body.joints) {
        if (seenJoints.has(jointId)) continue;
        seenJoints.add(jointId);
        for (const axis of jointAxes.get(jointId) ?? [])
          if (axis.unit === "deg") addDirection(axis.vector);
      }
    }
  }
  const cA: IAutoMovieVector3 | null = centroidOf(first);
  const cB: IAutoMovieVector3 | null = centroidOf(second);
  if (cA && cB)
    addDirection({ x: cB.x - cA.x, y: cB.y - cA.y, z: cB.z - cA.z });
  return directions;
}

function centroidOf(thing: IRelationThing): IAutoMovieVector3 | null {
  let sx: number = 0;
  let sy: number = 0;
  let sz: number = 0;
  let count: number = 0;
  for (const body of thing.bodies) {
    for (const point of body.points) {
      sx += point.x;
      sy += point.y;
      sz += point.z;
      ++count;
    }
  }
  if (!count) return null;
  return { x: sx / count, y: sy / count, z: sz / count };
}

/**
 * Certified outward-rounded swept AABB of `body.points` (excluding `body.radius`,
 * which is preserved by rigid motions) through `body.joints` under `readInterval`.
 *
 * Applies elementary axis transforms in leaf-to-root order matching `poseModel.ts`:
 * `delta = (F_0 * L_0 * F_0^-1) * ... * (F_{m-1} * L_{m-1} * F_{m-1}^-1)`.
 */
function sweepBodyBox(
  body: IRelationBody,
  jointAxes: ReadonlyMap<string, readonly IWorldAxis[]>,
  readInterval: (jointId: string, axisIndex: number) => readonly [number, number],
  basis: IBasis | null,
): IBox | null {
  // Flatten active elementary axes in leaf-to-root order.
  const steps: { readonly axis: IWorldAxis; readonly lo: number; readonly hi: number }[] = [];
  for (let j: number = body.joints.length - 1; j >= 0; --j) {
    const axes: readonly IWorldAxis[] | undefined = jointAxes.get(
      body.joints[j]!,
    );
    if (!axes) continue;
    for (let k: number = axes.length - 1; k >= 0; --k) {
      const axis: IWorldAxis = axes[k]!;
      const [lo, hi]: readonly [number, number] = readInterval(
        axis.jointId,
        axis.axisIndex,
      );
      if (!Number.isFinite(lo) || !Number.isFinite(hi)) return null;
      if (lo === 0 && hi === 0) continue;
      steps.push({ axis, lo: Math.min(lo, hi), hi: Math.max(lo, hi) });
    }
  }

  // Project initial rest points into target frame (`basis` or world).
  let currentPoints: IAutoMovieVector3[] = body.points.map((point) =>
    basis ? projectVector(point, basis) : point,
  );
  for (const point of currentPoints)
    if (
      !Number.isFinite(point.x) ||
      !Number.isFinite(point.y) ||
      !Number.isFinite(point.z)
    )
      return null;

  // Apply leading exact fixed transforms directly to points (no AABB wrapping loss)
  // until the first non-degenerate interval step is encountered.
  let box: IBox | null = null;
  let stepIndex: number = 0;
  for (; stepIndex < steps.length; ++stepIndex) {
    const { axis, lo, hi } = steps[stepIndex]!;
    if (lo !== hi) break;
    const vec: IAutoMovieVector3 = basis
      ? projectVector(axis.vector, basis)
      : axis.vector;
    if (axis.unit === "m") {
      const dx: number = lo * vec.x;
      const dy: number = lo * vec.y;
      const dz: number = lo * vec.z;
      currentPoints = currentPoints.map((p) => ({
        x: p.x + dx,
        y: p.y + dy,
        z: p.z + dz,
      }));
    } else {
      const piv: IAutoMovieVector3 = basis
        ? projectVector(axis.pivot, basis)
        : axis.pivot;
      const rad: number = lo * DEG_TO_RAD;
      const c: number = cosBinary64(rad);
      const s: number = sinBinary64(rad);
      currentPoints = currentPoints.map((p) =>
        rotatePointFixed(p, piv, vec, c, s),
      );
    }
  }

  if (stepIndex === steps.length) {
    // All steps were fixed (or static): enclose the transformed points with rounding margin.
    box = pointsToBox(
      currentPoints,
      steps.length > 0 || basis !== null ? steps.length + 1 : 0,
    );
    return box;
  }

  // First interval step operates directly on `currentPoints` (exact vertex hull),
  // carrying outward rounding allowance for any preceding fixed transforms,
  // then subsequent outer steps operate on the 8 corners of the enclosing AABB.
  {
    const { axis, lo, hi } = steps[stepIndex]!;
    box = sweepPointsStep(currentPoints, axis, lo, hi, basis, stepIndex + 1);
    if (!box) return null;
    ++stepIndex;
  }

  for (; stepIndex < steps.length; ++stepIndex) {
    const { axis, lo, hi } = steps[stepIndex]!;
    const corners: readonly IAutoMovieVector3[] = boxCorners(box);
    box = sweepPointsStep(corners, axis, lo, hi, basis, 1);
    if (!box) return null;
  }

  return box;
}

function rotatePointFixed(
  point: IAutoMovieVector3,
  pivot: IAutoMovieVector3,
  axis: IAutoMovieVector3,
  cosTheta: number,
  sinTheta: number,
): IAutoMovieVector3 {
  const vx: number = point.x - pivot.x;
  const vy: number = point.y - pivot.y;
  const vz: number = point.z - pivot.z;
  const axial: number = vx * axis.x + vy * axis.y + vz * axis.z;
  const vpx: number = vx - axial * axis.x;
  const vpy: number = vy - axial * axis.y;
  const vpz: number = vz - axial * axis.z;
  const wpx: number = axis.y * vpz - axis.z * vpy;
  const wpy: number = axis.z * vpx - axis.x * vpz;
  const wpz: number = axis.x * vpy - axis.y * vpx;
  return {
    x: point.x - vpx + cosTheta * vpx + sinTheta * wpx,
    y: point.y - vpy + cosTheta * vpy + sinTheta * wpy,
    z: point.z - vpz + cosTheta * vpz + sinTheta * wpz,
  };
}

function sweepPointsStep(
  points: readonly IAutoMovieVector3[],
  axis: IWorldAxis,
  lo: number,
  hi: number,
  basis: IBasis | null,
  errMultiplier: number,
): IBox | null {
  const vec: IAutoMovieVector3 = basis
    ? projectVector(axis.vector, basis)
    : axis.vector;
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;

  if (axis.unit === "m") {
    const dMinX: number = Math.min(lo * vec.x, hi * vec.x);
    const dMaxX: number = Math.max(lo * vec.x, hi * vec.x);
    const dMinY: number = Math.min(lo * vec.y, hi * vec.y);
    const dMaxY: number = Math.max(lo * vec.y, hi * vec.y);
    const dMinZ: number = Math.min(lo * vec.z, hi * vec.z);
    const dMaxZ: number = Math.max(lo * vec.z, hi * vec.z);
    const moveScale: number = Math.max(
      Math.abs(dMinX),
      Math.abs(dMaxX),
      Math.abs(dMinY),
      Math.abs(dMaxY),
      Math.abs(dMinZ),
      Math.abs(dMaxZ),
      1,
    );
    for (const p of points) {
      const scale: number = Math.max(
        Math.abs(p.x),
        Math.abs(p.y),
        Math.abs(p.z),
        moveScale,
      );
      const err: number = 256 * Number.EPSILON * scale * errMultiplier;
      const lx: number = p.x + dMinX - err;
      const hx: number = p.x + dMaxX + err;
      const ly: number = p.y + dMinY - err;
      const hy: number = p.y + dMaxY + err;
      const lz: number = p.z + dMinZ - err;
      const hz: number = p.z + dMaxZ + err;
      if (lx < minX) minX = lx;
      if (hx > maxX) maxX = hx;
      if (ly < minY) minY = ly;
      if (hy > maxY) maxY = hy;
      if (lz < minZ) minZ = lz;
      if (hz > maxZ) maxZ = hz;
    }
  } else {
    const piv: IAutoMovieVector3 = basis
      ? projectVector(axis.pivot, basis)
      : axis.pivot;
    const pivScale: number = Math.max(
      Math.abs(piv.x),
      Math.abs(piv.y),
      Math.abs(piv.z),
      1,
    );
    for (const p of points) {
      const vx: number = p.x - piv.x;
      const vy: number = p.y - piv.y;
      const vz: number = p.z - piv.z;
      const axial: number = vx * vec.x + vy * vec.y + vz * vec.z;
      const vpx: number = vx - axial * vec.x;
      const vpy: number = vy - axial * vec.y;
      const vpz: number = vz - axial * vec.z;
      // Preserve exact axial component without pivot cancellation when vpx === 0.
      const bx: number = p.x - vpx;
      const by: number = p.y - vpy;
      const bz: number = p.z - vpz;
      const wpx: number = vec.y * vpz - vec.z * vpy;
      const wpy: number = vec.z * vpx - vec.x * vpz;
      const wpz: number = vec.x * vpy - vec.y * vpx;
      const [rxLo, rxHi]: readonly [number, number] = trigInterval(
        vpx,
        wpx,
        lo,
        hi,
      );
      const [ryLo, ryHi]: readonly [number, number] = trigInterval(
        vpy,
        wpy,
        lo,
        hi,
      );
      const [rzLo, rzHi]: readonly [number, number] = trigInterval(
        vpz,
        wpz,
        lo,
        hi,
      );
      const scale: number = Math.max(
        Math.abs(p.x),
        Math.abs(p.y),
        Math.abs(p.z),
        pivScale,
      );
      const err: number = 256 * Number.EPSILON * scale * errMultiplier;
      const lx: number = bx + rxLo - err;
      const hx: number = bx + rxHi + err;
      const ly: number = by + ryLo - err;
      const hy: number = by + ryHi + err;
      const lz: number = bz + rzLo - err;
      const hz: number = bz + rzHi + err;
      if (lx < minX) minX = lx;
      if (hx > maxX) maxX = hx;
      if (ly < minY) minY = ly;
      if (hy > maxY) maxY = hy;
      if (lz < minZ) minZ = lz;
      if (hz > maxZ) maxZ = hz;
    }
  }

  if (
    !Number.isFinite(minX) ||
    !Number.isFinite(maxX) ||
    !Number.isFinite(minY) ||
    !Number.isFinite(maxY) ||
    !Number.isFinite(minZ) ||
    !Number.isFinite(maxZ)
  )
    return null;
  return { minX, maxX, minY, maxY, minZ, maxZ };
}

/**
 * Certified outward-rounded range of `a * cos(theta) + b * sin(theta)` for
 * `theta` in `[loDeg, hiDeg]` (degrees), using deterministic binary64 trig.
 */
function trigInterval(
  a: number,
  b: number,
  loDeg: number,
  hiDeg: number,
): readonly [number, number] {
  if (a === 0 && b === 0) return [0, 0];
  const radius: number = hypotBinary64(a, b);
  if (!Number.isFinite(radius)) return [-Infinity, Infinity];
  const spanDeg: number = hiDeg - loDeg;
  const err: number = 32 * Number.EPSILON * radius;
  if (spanDeg >= 360 || Math.abs(loDeg) > 1e6 || Math.abs(hiDeg) > 1e6)
    return [-radius - err, radius + err];
  const loRad: number = loDeg * DEG_TO_RAD;
  const hiRad: number = hiDeg * DEG_TO_RAD;
  const spanRad: number = hiRad - loRad;
  const atLo: number = a * cosBinary64(loRad) + b * sinBinary64(loRad);
  const atHi: number = a * cosBinary64(hiRad) + b * sinBinary64(hiRad);
  let low: number = Math.min(atLo, atHi);
  let high: number = Math.max(atLo, atHi);
  const phi: number = atan2Binary64(b, a);
  if (angleInSpan(phi, loRad, spanRad)) high = Math.max(high, radius);
  if (angleInSpan(phi + Math.PI, loRad, spanRad)) low = Math.min(low, -radius);
  return [low - err, high + err];
}

function angleInSpan(
  target: number,
  loRad: number,
  spanRad: number,
): boolean {
  const delta: number = (((target - loRad) % TWO_PI) + TWO_PI) % TWO_PI;
  return delta <= spanRad + ANGLE_MARGIN || TWO_PI - delta <= ANGLE_MARGIN;
}

function pointsToBox(
  points: readonly IAutoMovieVector3[],
  stepCount: number,
): IBox | null {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let scale: number = 1;
  for (const p of points) {
    if (p.x < minX) minX = p.x;
    if (p.x > maxX) maxX = p.x;
    if (p.y < minY) minY = p.y;
    if (p.y > maxY) maxY = p.y;
    if (p.z < minZ) minZ = p.z;
    if (p.z > maxZ) maxZ = p.z;
    scale = Math.max(scale, Math.abs(p.x), Math.abs(p.y), Math.abs(p.z));
  }
  const err: number = 256 * Number.EPSILON * scale * Math.max(stepCount, 1);
  const box: IBox = {
    minX: minX - err,
    maxX: maxX + err,
    minY: minY - err,
    maxY: maxY + err,
    minZ: minZ - err,
    maxZ: maxZ + err,
  };
  return Number.isFinite(box.minX) &&
    Number.isFinite(box.maxX) &&
    Number.isFinite(box.minY) &&
    Number.isFinite(box.maxY) &&
    Number.isFinite(box.minZ) &&
    Number.isFinite(box.maxZ)
    ? box
    : null;
}

function boxCorners(box: IBox): readonly IAutoMovieVector3[] {
  return [
    { x: box.minX, y: box.minY, z: box.minZ },
    { x: box.maxX, y: box.minY, z: box.minZ },
    { x: box.minX, y: box.maxY, z: box.minZ },
    { x: box.maxX, y: box.maxY, z: box.minZ },
    { x: box.minX, y: box.minY, z: box.maxZ },
    { x: box.maxX, y: box.minY, z: box.maxZ },
    { x: box.minX, y: box.maxY, z: box.maxZ },
    { x: box.maxX, y: box.maxY, z: box.maxZ },
  ];
}

function growBox(box: IBox, radius: number): IBox {
  const err: number = 16 * Number.EPSILON * (Math.abs(radius) + 1);
  const r: number = radius + err;
  return {
    minX: box.minX - r,
    maxX: box.maxX + r,
    minY: box.minY - r,
    maxY: box.maxY + r,
    minZ: box.minZ - r,
    maxZ: box.maxZ + r,
  };
}

function unionBox(a: IBox, b: IBox): IBox {
  return {
    minX: Math.min(a.minX, b.minX),
    maxX: Math.max(a.maxX, b.maxX),
    minY: Math.min(a.minY, b.minY),
    maxY: Math.max(a.maxY, b.maxY),
    minZ: Math.min(a.minZ, b.minZ),
    maxZ: Math.max(a.maxZ, b.maxZ),
  };
}

/**
 * Certified strictly positive lower bound on the Euclidean separation between
 * two core boxes grown by `radiusSum`. Returns `-Infinity` when boxes are not
 * provably strictly separated.
 */
function boxDistanceLowerBound(a: IBox, b: IBox, radiusSum: number): number {
  const dx: number = Math.max(0, a.minX - b.maxX, b.minX - a.maxX);
  const dy: number = Math.max(0, a.minY - b.maxY, b.minY - a.maxY);
  const dz: number = Math.max(0, a.minZ - b.maxZ, b.minZ - a.maxZ);
  if (dx === 0 && dy === 0 && dz === 0) return -Infinity;
  const dist: number = hypotBinary64(dx, hypotBinary64(dy, dz));
  if (!Number.isFinite(dist)) return -Infinity;
  const err: number = 16 * Number.EPSILON * (dist + radiusSum + 1);
  const gap: number = dist - radiusSum - err;
  return gap > 0 ? gap : -Infinity;
}

function orthonormalBasis(direction: IAutoMovieVector3): IBasis | null {
  const len: number = vectorLength(direction);
  if (len <= 0 || !Number.isFinite(len)) return null;
  const u0: IAutoMovieVector3 = {
    x: direction.x / len,
    y: direction.y / len,
    z: direction.z / len,
  };
  const ax: number = Math.abs(u0.x);
  const ay: number = Math.abs(u0.y);
  const az: number = Math.abs(u0.z);
  const ref: IAutoMovieVector3 =
    ax <= ay && ax <= az
      ? { x: 1, y: 0, z: 0 }
      : ay <= az
        ? { x: 0, y: 1, z: 0 }
        : { x: 0, y: 0, z: 1 };
  const raw1: IAutoMovieVector3 = cross(u0, ref);
  const len1: number = vectorLength(raw1);
  if (len1 <= 0 || !Number.isFinite(len1)) return null;
  const u1: IAutoMovieVector3 = {
    x: raw1.x / len1,
    y: raw1.y / len1,
    z: raw1.z / len1,
  };
  const raw2: IAutoMovieVector3 = cross(u0, u1);
  const len2: number = vectorLength(raw2);
  if (len2 <= 0 || !Number.isFinite(len2)) return null;
  const u2: IAutoMovieVector3 = {
    x: raw2.x / len2,
    y: raw2.y / len2,
    z: raw2.z / len2,
  };
  return { u0, u1, u2 };
}

function projectVector(
  v: IAutoMovieVector3,
  basis: IBasis,
): IAutoMovieVector3 {
  return {
    x: dot(v, basis.u0),
    y: dot(v, basis.u1),
    z: dot(v, basis.u2),
  };
}

function vectorLength(v: IAutoMovieVector3): number {
  return hypotBinary64(v.x, hypotBinary64(v.y, v.z));
}
