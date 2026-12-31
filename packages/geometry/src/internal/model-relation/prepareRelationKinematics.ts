import type {
  IAutoMovieModelReader,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { AutoMovieGeometryQuaternion } from "../../math/algebra/AutoMovieGeometryQuaternion";
import type { IJointLaw } from "../articulated-rig/IJointLaw";
import { lawLeaders } from "../articulated-rig/lawLeaders";
import {
  atan2Binary64,
  cosBinary64,
  hypotBinary64,
  sinBinary64,
} from "../binary64/binary64Operations";
import type { ILinePose } from "../model-lines/ILinePose";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { IStatedPoseCoupling } from "../model-runtime/IStatedPoseCoupling";
import { preparePushedPlaces } from "../model-runtime/preparePushedPlaces";
import { compose } from "../rigid-transforms/transform/compose";
import { cross } from "../vectors/vector3/cross";
import { dot } from "../vectors/vector3/dot";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationDependencies } from "./IRelationDependencies";
import type { IRelationKinematics } from "./IRelationKinematics";
import type { IRelationThing } from "./IRelationThing";
import { relationDependencies } from "./relationDependencies";

/** Parts of the travel of one coordinate at whose borders it is read. */
const PARTS: number = 8;

/** Degrees of a turn that has no end. */
const CIRCLE: readonly [number, number] = [0, 360];

/** Degrees to radians conversion factor. */
const DEG_TO_RAD: number = Math.PI / 180;

/** Full circle in radians. */
const TWO_PI: number = 2 * Math.PI;

/**
 * Prepare world-space joint axes, certified swept-motion bounds and a call-scoped
 * pose cache for {@link checkModelRelations}.
 */
export function prepareRelationKinematics(
  record: IModelRecord,
  state: (input: IAutoMovieModelReader.IState) => IAutoMovieModelReader.IState,
  pose: (state: IAutoMovieModelReader.IState) => ILinePose,
): IRelationKinematics {
  const { laws: applied, loose, unranged, travels }: IRelationDependencies =
    relationDependencies(record);
  const lawsById: Map<string, IJointLaw> = new Map(
    applied.map((law) => [law.id, law]),
  );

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
        AutoMovieGeometryQuaternion.rotateVector(
          frame.rotation,
          axis.direction,
        );
      const [rLo, rHi]: readonly [number, number] = axis.range ?? CIRCLE;
      const fullRange: readonly [number, number] = [
        Math.min(0, rLo, rHi),
        Math.max(0, rLo, rHi),
      ];
      const finiteSamples: boolean = axisSamplesInRange(axis.range);
      if (axis.unit === "deg") {
        const len: number = vectorLength(worldDir);
        // Normalization needs a nonzero length without overflow.
        if (len === 0 || len === Infinity) continue;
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
          finiteSamples,
        });
      } else {
        axes.push({
          jointId: joint.id,
          axisIndex,
          unit: "m",
          vector: worldDir,
          pivot: frame.translation,
          fullRange,
          finiteSamples,
        });
      }
    }
    jointAxes.set(joint.id, axes);
  }

  // The laws that each joint feeds directly, by a term or by the multiplier of one.
  const followers: Map<string, string[]> = new Map();
  for (const law of lawsById.values())
    for (const leader of lawLeaders(law)) {
      const fed: string[] | undefined = followers.get(leader);
      if (!fed) followers.set(leader, [law.id]);
      else if (fed.at(-1) !== law.id) fed.push(law.id);
    }

  const leaderCache: Map<string, readonly string[]> = new Map();

  /** The joints that move an asked joint and follow none, in depth-first first-seen order. */
  function leaders(id: string): readonly string[] {
    const cached: readonly string[] | undefined = leaderCache.get(id);
    if (cached) return cached;
    const seen: Set<string> = new Set();
    const roots: Set<string> = new Set();
    const visit = (joint: string): void => {
      if (seen.has(joint)) return;
      seen.add(joint);
      const law = lawsById.get(joint);
      if (!law) {
        roots.add(joint);
        return;
      }
      const known: readonly string[] | undefined = leaderCache.get(joint);
      if (known) for (const root of known) roots.add(root);
      else for (const leader of lawLeaders(law)) visit(leader);
    };
    visit(id);
    const resolved: readonly string[] = [...roots];
    leaderCache.set(id, resolved);
    return resolved;
  }

  /** Every law that the drivers move, each behind all that it follows. */
  function reachedLaws(
    drivers: readonly IRelationKinematics.IDriver[],
  ): readonly IJointLaw[] {
    const seen: Set<string> = new Set();
    const settled: IJointLaw[] = [];
    const visit = (id: string): void => {
      for (const follower of followers.get(id) ?? []) {
        if (seen.has(follower)) continue;
        seen.add(follower);
        visit(follower);
        settled.push(lawsById.get(follower)!);
      }
    };
    for (const { id } of drivers) visit(id);
    // A law settles after all that follow it, so the reverse puts leaders first.
    return settled.reverse();
  }

  /** The laws of the pair whose bounds were read last, kept for its next probe. */
  let selected:
    | {
        readonly first: IRelationThing;
        readonly second: IRelationThing | null;
        readonly drivers: readonly IRelationKinematics.IDriver[];
        readonly laws: readonly IJointLaw[];
      }
    | undefined;

  /**
   * The laws through which the drivers move the solids of a pair, each behind all that it
   * follows. A law that the drivers move without moving a solid is a matter of `canPrune` alone.
   */
  function carryingLaws(
    first: IRelationThing,
    second: IRelationThing | null,
    drivers: readonly IRelationKinematics.IDriver[],
  ): readonly IJointLaw[] {
    if (!lawsById.size) return [];
    if (
      selected?.first === first &&
      selected.second === second &&
      selected.drivers === drivers
    )
      return selected.laws;
    const seen: Set<string> = new Set();
    const moved: Set<string> = new Set(drivers.map(({ id }) => id));
    const laws: IJointLaw[] = [];
    const visit = (id: string): void => {
      const law: IJointLaw | undefined = lawsById.get(id);
      if (!law || seen.has(id)) return;
      seen.add(id);
      const direct: readonly string[] = lawLeaders(law);
      for (const leader of direct) visit(leader);
      if (!direct.some((leader) => moved.has(leader))) return;
      moved.add(id);
      laws.push(law);
    };
    for (const thing of second ? [first, second] : [first])
      for (const { joints } of thing.bodies) for (const id of joints) visit(id);
    selected = { first, second, drivers, laws };
    return laws;
  }

  const slackCache: Map<string, ISlack | null> = new Map();

  /**
   * Where a pushed follower may stand beside the place at which its leader touches it, or null
   * for a follower that a pose cannot state there or whose way has no end.
   */
  function slackOf(id: string): ISlack | null {
    const known: ISlack | null | undefined = slackCache.get(id);
    if (known !== undefined) return known;
    const coupling: IStatedPoseCoupling | undefined = loose.get(id);
    let slack: ISlack | null = null;
    if (coupling?.push && isStatable(coupling.leader)) {
      const [least, most]: readonly [number, number] =
        travels(id)[0]!.range ?? [-Infinity, Infinity];
      const greater: boolean = coupling.ahead !== "smaller";
      const front: number = greater ? most : least;
      const back: number = greater ? least : most;
      const held: boolean =
        Math.abs(front) < Infinity || (coupling.far !== undefined && !coupling.moves);
      if (held && (!coupling.moves || Math.abs(back) < Infinity))
        slack = { coupling, least, most, places: preparePushedPlaces(coupling) };
    }
    slackCache.set(id, slack);
    return slack;
  }

  /** Whether a pose may name a coordinate: one that follows none, or a pushed one with its leader. */
  function isStatable(id: string): boolean {
    return !lawsById.has(id) || slackOf(id) !== null;
  }

  function stateOf(at: IAutoMovieModelReader.IState): IAutoMovieModelReader.IState {
    if (!loose.size) return at;
    const stated: Record<string, readonly number[]> = {};
    const beside: string[] = [];
    for (const [id, row] of Object.entries(at)) {
      if (!loose.has(id)) stated[id] = row;
      else if (row[0] !== 0) beside.push(id);
    }
    // A pose states a pushed follower only together with every leader up to a free one.
    const stand = (id: string): number => {
      const done: readonly number[] | undefined = stated[id];
      if (done) return done[0]!;
      const slack: ISlack | null = loose.has(id) ? slackOf(id) : null;
      const value: number = slack
        ? standBeside(slack, stand(slack.coupling.leader), at[id]?.[0] ?? 0)
        : travels(id)[0]!.rest;
      stated[id] = [value];
      return value;
    };
    for (const id of beside) stand(id);
    return stated;
  }

  /** Widen what a law gives a pushed follower by the way that it may be ahead, up to its stop. */
  function widenBeside(
    id: string,
    [lo, hi]: readonly [number, number],
  ): readonly [number, number] {
    const slack: ISlack | null = slackOf(id);
    if (!slack) return [lo, hi];
    const { coupling: { ahead, far }, least, most } = slack;
    const way: number = far && "offset" in far ? Math.abs(far.offset) : Infinity;
    // Each rounded step to such a place grows with the leader and with the share, so the end
    // bounds them all without an allowance. A coordinate at its stop stays within the stop.
    return ahead === "smaller"
      ? [Math.min(lo, Math.max(lo - way, least)), hi]
      : [lo, Math.max(hi, Math.min(hi + way, most))];
  }

  // Call-scoped lazy caches (plain Maps, never module-level, never WeakMap).
  let cachedRestState: IAutoMovieModelReader.IState | undefined;
  let cachedRestPose: ILinePose | undefined;
  const singleDriverPoses: Map<string, ILinePose> = new Map();
  const fullSweepCache: Map<IRelationThing, IThingSweep | null> = new Map();
  const driverCache: Map<string, IRelationKinematics.IDriver> = new Map();

  function ensureRest(): IAutoMovieModelReader.IState {
    if (!cachedRestState) cachedRestState = state({});
    return cachedRestState;
  }

  function poseOf(at: IAutoMovieModelReader.IState): ILinePose {
    let movedId: string | null = null;
    let movedRow: readonly number[] | null = null;
    let movedCount: number = 0;
    for (const [id, row] of Object.entries(at)) {
      const axes: readonly IRelationDependencies.ITravel[] | null =
        loose.has(id) ? null : travels(id);
      if (row.some((value, axis) => value !== (axes ? axes[axis]!.rest : 0))) {
        ++movedCount;
        if (movedCount === 1) {
          movedId = id;
          movedRow = row;
        }
      }
    }
    if (movedCount === 0) {
      const rest: IAutoMovieModelReader.IState = ensureRest();
      if (!cachedRestPose) cachedRestPose = pose(rest);
      return cachedRestPose;
    }
    if (movedCount === 1 && movedId !== null && movedRow !== null) {
      const key: string = `${movedId}\0${movedRow.join(",")}`;
      const hit: ILinePose | undefined = singleDriverPoses.get(key);
      if (hit) return hit;
      const computed: ILinePose = pose(state(stateOf(at)));
      if (singleDriverPoses.size < MAX_SINGLE_DRIVER_POSES)
        singleDriverPoses.set(key, computed);
      return computed;
    }
    return pose(state(stateOf(at)));
  }

  function buildDriver(id: string): IRelationKinematics.IDriver {
    const cached: IRelationKinematics.IDriver | undefined = driverCache.get(id);
    if (cached) return cached;
    const axes: readonly IRelationDependencies.ITravel[] = travels(id);
    const axisEnds: (readonly number[])[] = [];
    const restRow: number[] = [];
    const endIntervals: [number, number][] = [];
    const fullIntervals: [number, number][] = [];
    const innerRows: (readonly number[])[] = [];
    let finiteSamples: boolean = true;
    for (const [index, { range, rest, ends, span }] of axes.entries()) {
      const [least, most]: readonly [number, number] = span;
      for (let part: number = 1; part < PARTS && most > least; ++part) {
        const value: number = least + ((most - least) * part) / PARTS;
        finiteSamples &&=
          range === null || (value >= range[0] &&
          value <= range[1]);
        innerRows.push(axes.map((other, axis) => (axis === index ? value : other.rest)));
      }
      axisEnds.push(ends);
      restRow.push(rest);
      let eLo: number = rest;
      let eHi: number = rest;
      for (const end of ends) {
        finiteSamples &&=
          range === null || (end >= range[0] &&
          end <= range[1]);
        if (end < eLo) eLo = end;
        if (end > eHi) eHi = end;
      }
      endIntervals.push([eLo, eHi]);
      const fLo: number = Math.min(eLo, least, most);
      const fHi: number = Math.max(eHi, least, most);
      // A driver with an open range cannot supply a closed swept box.
      finiteSamples &&= fLo > -Infinity && fHi < Infinity;
      fullIntervals.push([fLo, fHi]);
    }
    const driver: IRelationKinematics.IDriver = {
      id,
      axisEnds,
      restRow,
      endIntervals,
      fullIntervals,
      innerRows,
      finiteSamples,
    };
    driverCache.set(id, driver);
    return driver;
  }

  function collectDrivers(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IRelationKinematics.IDriver[] {
    const driverIds: Set<string> = new Set();
    for (const id of movingJoints(first, second))
      for (const leader of leaders(id)) driverIds.add(leader);
    const result: IRelationKinematics.IDriver[] = [];
    for (const id of driverIds) result.push(buildDriver(id));
    if (loose.size)
      for (const { id } of upstreamLaws(first, second)) {
        const slack: ISlack | null = slackOf(id);
        if (slack && slack.least < slack.most) result.push(buildBeside(id, slack));
      }
    return result;
  }

  /** The way of a pushed follower beside its leader, as one coordinate from -1 or 0 to 1. */
  function buildBeside(id: string, { coupling }: ISlack): IRelationKinematics.IDriver {
    const known: IRelationKinematics.IDriver | undefined = driverCache.get(id);
    if (known) return known;
    const least: number = coupling.moves ? -1 : 0;
    const innerRows: (readonly number[])[] = [];
    for (let part: number = 1; part < PARTS; ++part)
      innerRows.push([least + ((1 - least) * part) / PARTS]);
    const driver: IRelationKinematics.IDriver = {
      id,
      beside: true,
      axisEnds: [least ? [0, least, 1] : [0, 1]],
      restRow: [0],
      endIntervals: [[least, 1]],
      fullIntervals: [[least, 1]],
      innerRows,
      finiteSamples: true,
    };
    driverCache.set(id, driver);
    return driver;
  }

  /** The laws through which anything moves the solids of a pair, each once, followers first. */
  function upstreamLaws(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IJointLaw[] {
    const seen: Set<string> = new Set();
    const found: IJointLaw[] = [];
    const visit = (id: string): void => {
      const law: IJointLaw | undefined = lawsById.get(id);
      if (!law || seen.has(id)) return;
      seen.add(id);
      found.push(law);
      for (const leader of lawLeaders(law)) visit(leader);
    };
    for (const id of movingJoints(first, second)) visit(id);
    return found;
  }

  function collectUnread(
    first: IRelationThing,
    second: IRelationThing | null,
  ): readonly IRelationKinematics.IUnread[] {
    if (!loose.size && !unranged.size) return [];
    const found: Map<string, IRelationKinematics.IUnread> = new Map();
    for (const { id, terms } of upstreamLaws(first, second)) {
      const free: IStatedPoseCoupling | undefined = loose.get(id);
      if (free && !slackOf(id)) {
        const { range }: IRelationDependencies.ITravel = travels(id)[0]!;
        if (range === null || range[0] < range[1])
          found.set(id, {
            type: "ahead",
            id,
            leader: free.leader,
            stated: free.push === true && isStatable(free.leader),
          });
      }
      for (const { type, id: leader, times } of terms) {
        // The rows of its tables are all that such a channel changes, but a ratio has no last place.
        const endless: readonly (string | undefined)[] = type === "ratio" ? [leader, times] : [times];
        for (const channel of endless)
          if (channel !== undefined && unranged.has(channel) && !lawsById.has(channel))
            found.set(channel, { type: "unranged", id: channel });
      }
    }
    return [...found.values()];
  }

  function canPrune(drivers: readonly IRelationKinematics.IDriver[]): boolean {
    for (const driver of drivers) if (!driver.finiteSamples) return false;
    // Only a law that a driver moves can leave its travel, whether or not it moves a solid.
    const reached: readonly IJointLaw[] = reachedLaws(drivers);
    if (!reached.length) return true;
    const rest: IAutoMovieModelReader.IState = ensureRest();
    const driverMap: Map<string, IRelationKinematics.IDriver> = new Map(
      drivers.map((driver) => [driver.id, driver]),
    );
    const intervals: Map<string, readonly [number, number]> = new Map();
    for (const { id: lawId, terms } of reached) {
      // Only certify pure additive ratio laws (no tables, no products) whose follower range encloses all outputs.
      // Because IEEE-754 multiplication by a finite constant and left-to-right addition are monotone,
      // accumulating [lo, hi] in the exact term order of `modelState.ts` gives exact binary64 extrema.
      let sumLo: number = 0;
      let sumHi: number = 0;
      for (let t: number = 0; t < terms.length; ++t) {
        const term = terms[t]!;
        if (term.type !== "ratio" || term.times !== undefined) return false;
        const { ratio } = term;
        // Inactive leaders (including inactive table followers) retain their actual rest coordinate, not 0.
        const restVal: number = rest[term.id]?.[0] ?? 0;
        const leaderInterval: readonly [number, number] =
          intervals.get(term.id) ??
          driverMap.get(term.id)?.fullIntervals[0] ??
          [restVal, restVal];
        const a: number = leaderInterval[0] * ratio;
        const b: number = leaderInterval[1] * ratio;
        // The ratio can overflow before the interval sum.
        if (Math.abs(a) === Infinity || Math.abs(b) === Infinity) return false;
        const lo: number = Math.min(a, b);
        const hi: number = Math.max(a, b);
        sumLo = t === 0 ? lo : sumLo + lo;
        sumHi = t === 0 ? hi : sumHi + hi;
      }
      // An overflowed sum cannot certify pruning.
      if (Math.abs(sumLo) === Infinity || Math.abs(sumHi) === Infinity)
        return false;
      const { range }: IRelationDependencies.ITravel = travels(lawId)[0]!;
      if (range &&(sumLo < range[0] || sumHi > range[1])) return false;
      intervals.set(lawId, driverMap.has(lawId) ? widenBeside(lawId, [sumLo, sumHi]) : [sumLo, sumHi]);
    }
    return true;
  }

  /**
   * Filter out drivers that are provably geometrically invariant on every body of
   * `first` and `second` (e.g., rotations about a pivot on which a sphere's center
   * lies identically, with no active descendant moving it off that axis).
   */
  function filterActiveDrivers(
    first: IRelationThing,
    second: IRelationThing | null,
    drivers: readonly IRelationKinematics.IDriver[],
  ): readonly IRelationKinematics.IDriver[] {
    if (!drivers.length) return drivers;
    const driverSet: Set<string> = new Set(drivers.map(({ id }) => id));
    const bodies: readonly IRelationBody[] = second
      ? [...first.bodies, ...second.bodies]
      : first.bodies;
    const rest: IAutoMovieModelReader.IState = ensureRest();

    const active: IRelationKinematics.IDriver[] = [];
    for (const driver of drivers) {
      // Never drop a driver that participates in a law (may move followers).
      if (followers.has(driver.id)) {
        active.push(driver);
        continue;
      }
      if (!isDriverGeometricallyInvariant(driver.id, bodies, driverSet, rest))
        active.push(driver);
    }
    return active;
  }

  function isDriverGeometricallyInvariant(
    driverId: string,
    bodies: readonly IRelationBody[],
    driverSet: ReadonlySet<string>,
    rest: IAutoMovieModelReader.IState,
  ): boolean {
    const axes: readonly IWorldAxis[] = jointAxes.get(driverId) ?? [];
    // If a joint has no active world axes (e.g. zero axis vector), it moves nothing.
    for (const axis of axes) {
      if (axis.unit !== "deg") return false;
    }
    for (const body of bodies) {
      const idx: number = body.joints.indexOf(driverId);
      if (idx < 0) continue;
      // Only certify invariance for rigid part solids (flat site normals rotate with frame).
      if (body.carrier.type !== "part" || !body.points.length) return false;
      for (const axis of axes) {
        // Every rest point of `body` must lie identically on `(axis.pivot, axis.vector)`.
        for (const p of body.points) {
          if (!pointOnLineExact(p, axis.pivot, axis.vector)) return false;
        }
        // Every descendant joint strictly after `driverId` must keep those points on that line.
        for (let k: number = idx + 1; k < body.joints.length; ++k) {
          const childId: string = body.joints[k]!;
          const childRest: readonly number[] | undefined = rest[childId];
          const childActive: boolean =
            driverSet.has(childId) ||
            lawsById.has(childId) ||
            Boolean(childRest && childRest.some((v) => v !== 0));
          if (!childActive) continue;
          const childAxes: readonly IWorldAxis[] = jointAxes.get(childId) ?? [];
          for (const cAxis of childAxes) {
            if (cAxis.unit !== "deg") return false;
            // A sphere centered at a single point `p` stays fixed under ANY rotation
            // whose axis passes through `p`; multi-point bodies require the exact same line.
            if (body.points.length === 1) {
              if (!pointOnLineExact(body.points[0]!, cAxis.pivot, cAxis.vector))
                return false;
            } else {
              if (!pointOnLineExact(cAxis.pivot, axis.pivot, axis.vector))
                return false;
              const c: IAutoMovieVector3 = cross(axis.vector, cAxis.vector);
              if (c.x !== 0 || c.y !== 0 || c.z !== 0) return false;
            }
          }
        }
      }
    }
    return true;
  }

  /**
   * Build the certified `[lo, hi]` interval map for the drivers and the given laws, leaders
   * first, from the current partial driver assignment (supports partial axis prefix on a driver).
   */
  function resolveJointIntervals(
    laws: readonly IJointLaw[],
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): Map<string, readonly (readonly [number, number])[]> | null {
    const rest: IAutoMovieModelReader.IState = ensureRest();
    const map: Map<string, readonly (readonly [number, number])[]> = new Map();
    /** The pushed followers that may stand beside their leader in this branch. */
    const beside: Set<string> = new Set();
    for (const driver of drivers) {
      const fixed: readonly number[] | undefined = assigned.get(driver.id);
      if (driver.beside) {
        if (!fixed?.length || fixed[0] !== 0) beside.add(driver.id);
        continue;
      }
      const fallback = includeInner
        ? driver.fullIntervals
        : driver.endIntervals;
      if (!fixed) {
        map.set(driver.id, fallback);
      } else if (fixed.length === fallback.length) {
        map.set(
          driver.id,
          fixed.map((v) => [v, v] as const),
        );
      } else {
        // Partial axis assignment within one multi-axis driver.
        const merged: (readonly [number, number])[] = [];
        for (let k: number = 0; k < fallback.length; ++k) {
          if (k < fixed.length) {
            const v: number = fixed[k]!;
            merged.push([v, v]);
          } else {
            merged.push(fallback[k]!);
          }
        }
        map.set(driver.id, merged);
      }
    }
    for (const { id: lawId, terms } of laws) {
      let sumLo: number = 0;
      let sumHi: number = 0;
      for (const term of terms) {
        if (term.type !== "ratio" || term.times !== undefined) return null;
        const leaderRow = map.get(term.id);
        const restVal: number = rest[term.id]?.[0] ?? 0;
        const [lLo, lHi]: readonly [number, number] = leaderRow
          ? leaderRow[0]!
          : [restVal, restVal];
        const a: number = lLo * term.ratio;
        const b: number = lHi * term.ratio;
        // The ratio can overflow before the interval sum.
        if (Math.abs(a) === Infinity || Math.abs(b) === Infinity) return null;
        const lo: number = Math.min(a, b);
        const hi: number = Math.max(a, b);
        const err: number =
          16 * Number.EPSILON * (Math.abs(lo) + Math.abs(hi) + 1);
        sumLo += lo - err;
        sumHi += hi + err;
      }
      // An overflowed sum cannot certify pruning.
      if (Math.abs(sumLo) === Infinity || Math.abs(sumHi) === Infinity)
        return null;
      map.set(lawId, [beside.has(lawId) ? widenBeside(lawId, [sumLo, sumHi]) : [sumLo, sumHi]]);
    }
    return map;
  }

  /**
   * Compute or fetch the unconditional full-travel swept AABB of a thing
   * (valid whenever `record.laws` does not affect any joint carrying the thing,
   * all carrying joints have finite sample coordinates, and all rest at zero).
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
      // Only cache unconditionally when no joint in body.joints participates in a law,
      // all generated end/inner samples are finite, and all joints rest at 0.
      for (const jId of body.joints) {
        if (lawsById.has(jId) || followers.has(jId)) return null;
        const restRow = rest[jId];
        if (restRow && restRow.some((v) => v !== 0)) return null;
        const axes = jointAxes.get(jId);
        if (axes && axes.some((a) => !a.finiteSamples)) return null;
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
    return least < Infinity ? least : -Infinity;
  }

  function apartLowerBound(
    first: IRelationThing,
    second: IRelationThing,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number {
    if (!first.bodies.length || !second.bodies.length) return -Infinity;
    const intervals = resolveJointIntervals(
      carryingLaws(first, second, drivers),
      drivers,
      assigned,
      includeInner,
    );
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
    return planeLowerBound(
      thing,
      { x: 0, y: 1, z: 0 },
      0,
      drivers,
      assigned,
      includeInner,
    );
  }

  function planeLowerBound(
    thing: IRelationThing,
    normal: IAutoMovieVector3,
    offset: number,
    drivers: readonly IRelationKinematics.IDriver[],
    assigned: ReadonlyMap<string, readonly number[]>,
    includeInner: boolean,
  ): number {
    if (!thing.bodies.length || Math.abs(offset) === Infinity) return -Infinity;
    const intervals = resolveJointIntervals(
      carryingLaws(thing, null, drivers),
      drivers,
      assigned,
      includeInner,
    );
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
    const { x: nx, y: ny, z: nz } = normal;
    const axisKind: 0 | 1 | 2 | 3 | 4 | 5 | 6 =
      nx === 1 && ny === 0 && nz === 0
        ? 1
        : nx === -1 && ny === 0 && nz === 0
          ? 2
          : nx === 0 && ny === 1 && nz === 0
            ? 3
            : nx === 0 && ny === -1 && nz === 0
              ? 4
              : nx === 0 && ny === 0 && nz === 1
                ? 5
                : nx === 0 && ny === 0 && nz === -1
                  ? 6
                  : 0;
    const basis: IBasis | null =
      axisKind === 0 ? orthonormalBasis(normal) : null;
    if (axisKind === 0 && !basis) return -Infinity;
    let minClearance: number = Infinity;
    for (const body of thing.bodies) {
      if (!isBodyEnvelopeSupported(body)) return -Infinity;
      const coreBox: IBox | null = sweepBodyBox(
        body,
        jointAxes,
        readInterval,
        basis,
      );
      if (!coreBox) return -Infinity;
      const projMin: number =
        axisKind === 1 || axisKind === 0
          ? coreBox.minX
          : axisKind === 2
            ? -coreBox.maxX
            : axisKind === 3
              ? coreBox.minY
              : axisKind === 4
                ? -coreBox.maxY
                : axisKind === 5
                  ? coreBox.minZ
                  : -coreBox.maxZ;
      const err: number =
        16 *
        Number.EPSILON *
        (Math.abs(projMin) + Math.abs(body.radius) + Math.abs(offset) + 1);
      const low: number = projMin - body.radius - offset - err;
      // A projection may overflow before subtracting the rounding allowance.
      if (Math.abs(low) === Infinity) return -Infinity;
      minClearance = Math.min(low, minClearance);
    }
    return minClearance < Infinity ? minClearance : -Infinity;
  }

  return {
    ensureRest,
    poseOf,
    stateOf,
    collectDrivers,
    collectUnread,
    canPrune,
    filterActiveDrivers,
    fullSweptApart,
    apartLowerBound,
    aboveLowerBound,
    planeLowerBound,
  };
}

/** The room of a pushed follower beside its leader, within its own stops. */
interface ISlack {
  readonly coupling: IStatedPoseCoupling;
  readonly least: number;
  readonly most: number;
  readonly places: ReturnType<typeof preparePushedPlaces>;
}

/**
 * The place of a pushed follower at a share of its way, 1 at the end ahead and -1 at the end behind.
 * A stop ends either way. A leader that takes it past a stop leaves it there, for the state to refuse.
 */
function standBeside(
  { least, most, places }: ISlack, leader: number, share: number,
): number {
  const { behind, near, far } = places(leader);
  const goal: number = share > 0 ? far : behind;
  const end: number = Math.min(Math.max(goal, least), most);
  if (share === 0 || Math.sign(end - near) !== Math.sign(goal - near)) return near;
  return Math.abs(share) === 1 ? end : near + Math.abs(share) * (end - near);
}

/** Conservative angular margin (rad) for stationary-point containment tests. */
const ANGLE_MARGIN: number = 1e-11;

/** The joints that move one thing against the other, from the root of each chain. */
function movingJoints(
  first: IRelationThing,
  second: IRelationThing | null,
): readonly string[] {
  const chains: readonly (readonly string[])[] = [
    ...first.bodies.map((body) => body.joints),
    ...(second ? second.bodies.map((body) => body.joints) : [[]]),
  ];
  return [...new Set(chains.flat())].filter(
    (id) => !chains.every((chain) => chain.includes(id)),
  );
}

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
  /** World joint frame origin (used for both `"deg"` pivot and `"m"` poseModel rounding scale). */
  readonly pivot: IAutoMovieVector3;
  /** Default `[lo, hi]` covering rest + ends + inner (`range ?? [0, 360]`). */
  readonly fullRange: readonly [number, number];
  /** True when all generated end and inner coordinates of this axis stay finite. */
  readonly finiteSamples: boolean;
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

/** Check whether all end and inner sample coordinates for one axis stay finite and in range. */
function axisSamplesInRange(
  range: readonly [number, number] | null,
): boolean {
  const [least, most]: readonly [number, number] = range ?? CIRCLE;
  if (least === -Infinity || most === Infinity || least > most) return false;
  for (let part: number = 1; part < PARTS && most > least; ++part) {
    const value: number = least + ((most - least) * part) / PARTS;
    if (value >= least && value <= most) continue;
    return false;
  }
  return true;
}

/** Exact test that `point` lies on the line `(pivot, unitAxis)` with zero perpendicular offset. */
function pointOnLineExact(
  point: IAutoMovieVector3,
  pivot: IAutoMovieVector3,
  axis: IAutoMovieVector3,
): boolean {
  const vx: number = point.x - pivot.x;
  const vy: number = point.y - pivot.y;
  const vz: number = point.z - pivot.z;
  if (vx === 0 && vy === 0 && vz === 0) return true;
  const axial: number = vx * axis.x + vy * axis.y + vz * axis.z;
  return (
    vx - axial * axis.x === 0 &&
    vy - axial * axis.y === 0 &&
    vz - axial * axis.z === 0
  );
}

/**
 * Guard against degenerate bodies or site carriers whose `rides` joint is outside
 * `body.joints` (see `poseModel.ts` `moveSite` fallback to `moveBase`).
 */
function isBodyEnvelopeSupported(body: IRelationBody): boolean {
  if (!body.points.length || body.radius < 0 || body.radius === Infinity)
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
  readInterval: (
    jointId: string,
    axisIndex: number,
  ) => readonly [number, number],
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
  return least < Infinity ? least : -Infinity;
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
    // A direction cannot be normalized after length overflow.
    if (len <= 0 || len === Infinity) return;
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
 * Because `poseModel.ts` composes through every joint frame origin `F_j.translation`
 * even for prismatic sliders (`(origin + slide) - origin`), every step's outward
 * error accounts for `axis.pivot` magnitude as well as point and travel magnitude.
 */
function sweepBodyBox(
  body: IRelationBody,
  jointAxes: ReadonlyMap<string, readonly IWorldAxis[]>,
  readInterval: (
    jointId: string,
    axisIndex: number,
  ) => readonly [number, number],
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
      // Open angular limits cannot enclose one sweep.
      if (Math.abs(lo) === Infinity || Math.abs(hi) === Infinity) return null;
      if (lo === 0 && hi === 0) continue;
      steps.push({ axis, lo: Math.min(lo, hi), hi: Math.max(lo, hi) });
    }
  }

  // Project initial rest points into target frame (`basis` or world).
  let currentPoints: IAutoMovieVector3[] = body.points.map((point) =>
    basis ? projectVector(point, basis) : point,
  );
  // Projection onto a basis can overflow before the sweep.
  for (const point of currentPoints)
    if (
      Math.abs(point.x) === Infinity ||
      Math.abs(point.y) === Infinity ||
      Math.abs(point.z) === Infinity
    )
      return null;

  // Apply leading exact fixed transforms directly to points (no AABB wrapping loss)
  // until the first non-degenerate interval step is encountered, tracking the
  // largest joint-frame origin scale touched so rounding matches `poseModel.ts`.
  let box: IBox | null = null;
  let stepIndex: number = 0;
  let maxFixedScale: number = 1;
  for (; stepIndex < steps.length; ++stepIndex) {
    const { axis, lo, hi } = steps[stepIndex]!;
    if (lo !== hi) break;
    maxFixedScale = Math.max(
      maxFixedScale,
      Math.abs(axis.pivot.x),
      Math.abs(axis.pivot.y),
      Math.abs(axis.pivot.z),
    );
    const vec: IAutoMovieVector3 = basis
      ? projectVector(axis.vector, basis)
      : axis.vector;
    if (axis.unit === "m") {
      const dx: number = lo * vec.x;
      const dy: number = lo * vec.y;
      const dz: number = lo * vec.z;
      maxFixedScale = Math.max(
        maxFixedScale,
        Math.abs(dx),
        Math.abs(dy),
        Math.abs(dz),
      );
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
    // All steps were fixed (or static): enclose transformed points with rounding margin
    // scaled by both point magnitude and all touched joint-frame origins.
    box = pointsToBox(
      currentPoints,
      steps.length > 0 || basis !== null ? steps.length + 1 : 0,
      maxFixedScale,
    );
    return box;
  }

  // First interval step operates directly on `currentPoints` (exact vertex hull),
  // carrying outward rounding allowance for any preceding fixed transforms,
  // then subsequent outer steps operate on the 8 corners of the enclosing AABB.
  {
    const { axis, lo, hi } = steps[stepIndex]!;
    box = sweepPointsStep(
      currentPoints,
      axis,
      lo,
      hi,
      basis,
      stepIndex + 1,
      maxFixedScale,
    );
    if (!box) return null;
    ++stepIndex;
  }

  for (; stepIndex < steps.length; ++stepIndex) {
    const { axis, lo, hi } = steps[stepIndex]!;
    const corners: readonly IAutoMovieVector3[] = boxCorners(box);
    box = sweepPointsStep(corners, axis, lo, hi, basis, 1, 1);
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
  priorScale: number,
): IBox | null {
  const vec: IAutoMovieVector3 = basis
    ? projectVector(axis.vector, basis)
    : axis.vector;
  const piv: IAutoMovieVector3 = basis
    ? projectVector(axis.pivot, basis)
    : axis.pivot;
  const pivScale: number = Math.max(
    priorScale,
    Math.abs(axis.pivot.x),
    Math.abs(axis.pivot.y),
    Math.abs(axis.pivot.z),
    Math.abs(piv.x),
    Math.abs(piv.y),
    Math.abs(piv.z),
    1,
  );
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
      pivScale,
      Math.abs(dMinX),
      Math.abs(dMaxX),
      Math.abs(dMinY),
      Math.abs(dMaxY),
      Math.abs(dMinZ),
      Math.abs(dMaxZ),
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

  return closedSweepBox({ minX, maxX, minY, maxY, minZ, maxZ });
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
  // An overflowing amplitude leaves both limits open.
  if (radius === Infinity) return [-Infinity, Infinity];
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
  minScale: number,
): IBox | null {
  let minX: number = Infinity;
  let maxX: number = -Infinity;
  let minY: number = Infinity;
  let maxY: number = -Infinity;
  let minZ: number = Infinity;
  let maxZ: number = -Infinity;
  let scale: number = Math.max(minScale, 1);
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
  return closedSweepBox(box);
}

/** Only ordered, closed intervals certify a separation after outward rounding. */
function closedSweepBox(box: IBox): IBox | null {
  return -Infinity < box.minX && box.minX <= box.maxX && box.maxX < Infinity &&
    -Infinity < box.minY && box.minY <= box.maxY && box.maxY < Infinity &&
    -Infinity < box.minZ && box.minZ <= box.maxZ && box.maxZ < Infinity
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
  // An overflowing distance cannot be reduced by the rounding error.
  if (dist === Infinity) return -Infinity;
  const err: number = 16 * Number.EPSILON * (dist + radiusSum + 1);
  const gap: number = dist - radiusSum - err;
  return gap > 0 ? gap : -Infinity;
}

function orthonormalBasis(direction: IAutoMovieVector3): IBasis | null {
  const len: number = vectorLength(direction);
  // A direction cannot be normalized after length overflow.
  if (len <= 0 || len === Infinity) return null;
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
  // A direction cannot be normalized after length overflow.
  if (len1 <= 0 || len1 === Infinity) return null;
  const u1: IAutoMovieVector3 = {
    x: raw1.x / len1,
    y: raw1.y / len1,
    z: raw1.z / len1,
  };
  const raw2: IAutoMovieVector3 = cross(u0, u1);
  const len2: number = vectorLength(raw2);
  // A direction cannot be normalized after length overflow.
  if (len2 <= 0 || len2 === Infinity) return null;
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
