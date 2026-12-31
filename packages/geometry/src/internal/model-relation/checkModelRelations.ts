import type {
  IAutoMovieModelMirror,
  IAutoMovieModelReader,
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

import { hypotBinary64 } from "../binary64/binary64Operations";
import { familyFinding } from "../family/familyFinding";
import { weldDistance } from "../mesh-topology/weldDistance";
import type { ILinePose } from "../model-lines/ILinePose";
import type { IModelRecord } from "../model-runtime/IModelRecord";
import type { ModelIssues } from "../model-runtime/ModelIssues";
import { invertFrame } from "../model-runtime/invertFrame";
import { modelState } from "../model-runtime/modelState";
import { poseModel } from "../model-runtime/poseModel";
import { preparePoint } from "../rigid-transforms/rigidTransform/preparePoint";
import { compose } from "../rigid-transforms/transform/compose";
import { dot } from "../vectors/vector3/dot";
import type { IRelationBody } from "./IRelationBody";
import type { IRelationKinematics } from "./IRelationKinematics";
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationName } from "./IRelationName";
import type { IRelationPlaced } from "./IRelationPlaced";
import type { IRelationThing } from "./IRelationThing";
import { prepareRelationApart } from "./prepareRelationApart";
import { prepareRelationKinematics } from "./prepareRelationKinematics";
import { prepareRelationThings } from "./prepareRelationThings";
import { relationCarrier } from "./relationCarrier";
import { relationInside } from "./relationInside";
import { relationMetres } from "./relationMetres";
import { relationMotion } from "./relationMotion";
import { relationNames } from "./relationNames";
import { relationOn } from "./relationOn";
import { searchRelationWorst } from "./searchRelationWorst";

/**
 * Tell every declared relation that the built model breaks, once for each
 * pair of names, at the pose where the most is missing. It is asked at the poses
 * that it states, or else at those of `relationStates`.
 *
 * A relation holds when no more is missing than the coordinates of both things
 * can part by rounding.
 *
 * A follower stands where its leaders take it, by the couplings that `modelState` applies.
 * One that is only pushed is read at the ends of its room beside that place and between them.
 * Where that room has no end or no pose can state it, or a leader has no last place, a warning
 * says that the relation is not read there.
 *
 * @param indices Ordinals of the relations in the declaration, where some were dropped.
 */
export function checkModelRelations(
  record: IModelRecord, relations: readonly IAutoMovieModelRelation[],
  repeats: readonly IAutoMovieModelRepeat[], issues: ModelIssues, indices?: readonly number[],
  mirrors?: readonly IAutoMovieModelMirror[],
): void {
  if (!relations.length) return;
  const state: ReturnType<typeof modelState> = modelState(record);
  const pose: ReturnType<typeof poseModel> = poseModel(record);
  let kinematicsCache: IRelationKinematics | undefined;
  const getKinematics = (): IRelationKinematics =>
    (kinematicsCache ??= prepareRelationKinematics(record, state, pose));
  const resolveThing: (thing: IAutoMovieModelRelation.Thing) => IRelationThing =
    prepareRelationThings(record);
  const parts: Set<string> = new Set(
    record.features.map(({ source }) => source.path[0]),
  );
  const copies: ReturnType<typeof relationNames> = relationNames(
    repeats,
    (part) => parts.has(part),
    mirrors,
  );
  const things: Map<string, { readonly thing: IRelationThing; readonly reach: number }> = new Map();
  /** The relations and coordinates already warned of, since one relation compares many pairs. */
  const unread: Set<string> = new Set();
  for (const [i, relation] of relations.entries()) {
    const index: number = indices?.[i] ?? i;
    try {
      check(relation, index);
    } catch (error) {
      issues.collect(error, "model.relation", ["relations", index]);
    }
  }

  function check(relation: IAutoMovieModelRelation, index: number): void {
    const least: number = (relation.type === "apart" || relation.type === "above" || relation.type === "clear"
      ? relation.distance
      : relation.margin) ?? 0;
    if (least < 0)
      throw new RangeError("A relation cannot ask for a negative distance");
    const first: readonly IRelationName[] = relation.things.flatMap(names);
    if (relation.type === "above") {
      for (const { thing } of first) {
        const a = find(thing);
        judge(
          relation,
          index,
          a.thing,
          null,
          a.reach,
          () => (posed) => above(a.thing, posed, least),
          (kinematics, drivers, assigned, includeInner) => {
            const height: number = kinematics.aboveLowerBound(
              a.thing,
              drivers,
              assigned,
              includeInner,
            );
            return height === -Infinity ? Infinity : least - height;
          },
        );
      }
      return;
    }
    if (relation.type === "clear") {
      const normal: IAutoMovieVector3 = unitNormal(relation.normal);
      const offset: number = relation.offset ?? 0;
      if (Math.abs(offset) === Infinity)
        throw new RangeError("A plane relation requires a finite offset");
      if (relation.of === undefined) {
        for (const { thing } of first) {
          const a = find(thing);
          judge(
            relation,
            index,
            a.thing,
            null,
            a.reach,
            () => (posed) =>
              clearPlane(a.thing, posed, null, normal, offset, least),
            (kinematics, drivers, assigned, includeInner) => {
              const clearance: number = kinematics.planeLowerBound(
                a.thing,
                normal,
                offset,
                drivers,
                assigned,
                includeInner,
              );
              return clearance === -Infinity ? Infinity : least - clearance;
            },
          );
        }
        return;
      }
      const carriers: readonly IRelationName[] = names(relation.of);
      for (const { thing, repeat, copy } of first) {
        const own = carriers.length === 1
          ? carriers[0]
          : carriers.find(
              (carrier) => carrier.repeat === repeat && carrier.copy === copy,
            );
        if (!own)
          throw new RangeError(`Name the copy of ${relation.of} that belongs to ${label(thing)}`);
        const a = find(thing);
        const b = find(own.thing);
        const carrierBody: IRelationBody = singleCarrierBody(b.thing);
        judge(
          relation,
          index,
          a.thing,
          b.thing,
          Math.max(a.reach, b.reach),
          () => (posed) =>
            clearPlane(a.thing, posed, carrierBody, normal, offset, least),
          null,
        );
      }
      return;
    }
    if (relation.type === "apart") {
      // Linear-memory O(N + M) deduplication of unordered pairs (never retains N*(N-1)/2 pair strings).
      const firstUnique: { readonly thing: IAutoMovieModelRelation.Thing; readonly key: string }[] = [];
      const firstIndex: Map<string, number> = new Map();
      for (const { thing } of first) {
        const key: string = JSON.stringify(thing);
        if (firstIndex.has(key)) continue;
        firstIndex.set(key, firstUnique.length);
        firstUnique.push({ thing, key });
      }
      const secondUnique: { readonly thing: IAutoMovieModelRelation.Thing; readonly key: string }[] = [];
      const secondSet: Set<string> = new Set();
      for (const { thing } of relation.from.flatMap(names)) {
        const key: string = JSON.stringify(thing);
        if (secondSet.has(key)) continue;
        secondSet.add(key);
        secondUnique.push({ thing, key });
      }
      const hasExplicitPoses: boolean = Boolean(relation.poses?.length);
      for (let i: number = 0; i < firstUnique.length; ++i) {
        const { thing, key: one } = firstUnique[i]!;
        const oneInSecond: boolean = secondSet.has(one);
        for (let j: number = 0; j < secondUnique.length; ++j) {
          const { thing: other, key: two } = secondUnique[j]!;
          if (one === two) continue;
          if (oneInSecond) {
            const prior: number | undefined = firstIndex.get(two);
            if (prior !== undefined && prior < i) continue;
          }
          const a = findByKey(one, thing);
          const b = findByKey(two, other);
          const near: number = weldDistance(Math.max(a.reach, b.reach));
          if (!hasExplicitPoses) {
            const kinematics: IRelationKinematics = getKinematics();
            kinematics.ensureRest();
            const fastSep: number = kinematics.fullSweptApart(a.thing, b.thing);
            if (fastSep !== -Infinity && least - fastSep <= near) continue;
          }
          judge(
            relation,
            index,
            a.thing,
            b.thing,
            Math.max(a.reach, b.reach),
            () => prepareRelationApart(a.thing, b.thing, least),
            (kinematics, drivers, assigned, includeInner) => {
              const sep: number = kinematics.apartLowerBound(
                a.thing,
                b.thing,
                drivers,
                assigned,
                includeInner,
              );
              return sep === -Infinity ? Infinity : least - sep;
            },
          );
        }
      }
      return;
    }
    const carriers: readonly IRelationName[] = names(relation.of);
    for (const { thing, repeat, copy } of first) {
      const own = carriers.length === 1
        ? carriers[0]
        : carriers.find(
            (carrier) => carrier.repeat === repeat && carrier.copy === copy,
          );
      if (!own)
        throw new RangeError(`Name the copy of ${relation.of} that belongs to ${label(thing)}`);
      const a = find(thing);
      const b = find(own.thing);
      const carrier: ReturnType<typeof relationCarrier> = relationCarrier(
        b.thing,
      );
      judge(
        relation,
        index,
        a.thing,
        b.thing,
        Math.max(a.reach, b.reach),
        () => (posed, near) => {
          const inverse: IAutoMovieTransform = invertFrame(
            relationMotion(carrier.body, posed),
          );
          const placed: readonly IRelationPlaced[] = a.thing.bodies.map(
            (body) => move(body, compose(inverse, relationMotion(body, posed))),
          );
          return relation.type === "inside"
            ? relationInside(carrier, placed, least)
            : relationOn(carrier, placed, least, near);
        },
        null,
      );
    }
  }

  /** What a name stands for. A relation of a part that is left out has nothing to measure. */
  function names(
    thing: IAutoMovieModelRelation.Thing,
  ): readonly IRelationName[] {
    const part: string | null = typeof thing === "string"
      ? thing
      : "part" in thing
        ? thing.part
        : null;
    if (part !== null && issues.blocked.has(part)) throw issues.lost(part);
    return copies(thing);
  }

  function find(
    thing: IAutoMovieModelRelation.Thing,
  ): { readonly thing: IRelationThing; readonly reach: number } {
    return findByKey(JSON.stringify(thing), thing);
  }

  function findByKey(
    key: string,
    thing: IAutoMovieModelRelation.Thing,
  ): { readonly thing: IRelationThing; readonly reach: number } {
    let found = things.get(key);
    if (!found) {
      const resolved: IRelationThing = resolveThing(thing);
      found = { thing: resolved, reach: reach(resolved) };
      things.set(key, found);
    }
    return found;
  }

  function judge(
    { type, poses }: IAutoMovieModelRelation,
    index: number,
    a: IRelationThing,
    b: IRelationThing | null,
    maxReach: number,
    prepareMeasure: () => (posed: ILinePose, near: number) => IRelationMiss,
    bound:
      | ((
          kinematics: IRelationKinematics,
          drivers: readonly IRelationKinematics.IDriver[],
          assigned: ReadonlyMap<string, readonly number[]>,
          includeInner: boolean,
        ) => number)
      | null,
  ): void {
    const near: number = weldDistance(maxReach);
    let worst: { readonly miss: IRelationMiss; readonly at: IAutoMovieModelReader.IState } | undefined;
    /** What each driver takes at rest. A stated pose tells every coordinate that is not zero. */
    const rests: Map<string, readonly number[]> = new Map();
    /** The pushed followers that stand beside their leader there, which are always told. */
    const beside: Set<string> = new Set();
    if (poses?.length) {
      const measure = prepareMeasure();
      const states: readonly IAutoMovieModelReader.IState[] = poses.map(
        (stands) =>
          Object.fromEntries(stands.map(({ joint, at }) => [joint, at])),
      );
      for (const at of states) {
        const miss: IRelationMiss = measure(pose(state(at)), near);
        if (!worst || miss.missing > worst.miss.missing) worst = { miss, at };
      }
    } else {
      const kinematics: IRelationKinematics = getKinematics();
      kinematics.ensureRest();
      const allDrivers: readonly IRelationKinematics.IDriver[] =
        kinematics.collectDrivers(a, b);
      const prunable: boolean = bound !== null &&
        kinematics.canPrune(allDrivers);
      const activeDrivers: readonly IRelationKinematics.IDriver[] = prunable
        ? kinematics.filterActiveDrivers(a, b, allDrivers)
        : allDrivers;
      const upperBound = prunable
        ? (
            assigned: ReadonlyMap<string, readonly number[]>,
            includeInner: boolean,
          ): number => bound!(kinematics, activeDrivers, assigned, includeInner)
        : null;
      let measure: ((posed: ILinePose, near: number) => IRelationMiss) | undefined;
      worst = searchRelationWorst(
        activeDrivers,
        near,
        (at) => {
          measure ??= prepareMeasure();
          return measure(kinematics.poseOf(at), near);
        },
        upperBound,
      );
      for (const { id, restRow, beside: apart } of activeDrivers)
        if (!apart) rests.set(id, restRow);
        else if ((worst?.at[id]?.[0] ?? 0) !== 0) beside.add(id);
      if (worst) worst = { miss: worst.miss, at: kinematics.stateOf(worst.at) };
      for (const place of kinematics.collectUnread(a, b)) tellUnread(place, index);
    }
    if (!worst) return;
    const { miss, at } = worst;
    if (miss.missing <= near) return;
    const turned: readonly string[] = Object.entries(at)
      .filter(([id, row]) => beside.has(id) || row.some((value, axis) => value !== (rests.get(id)?.[axis] ?? 0)))
      .map(([id, row]) => `${id} at ${row.join(", ")}`);
    const target: string = type === "clear"
      ? b
        ? `the plane of ${b.name}`
        : "the plane"
      : b
        ? b.name
        : "what carries the model";
    issues.errors.push(familyFinding("model.relation", "range", ["relations", index], miss.missing,
      `${a.name} ${miss.reason} ${target} ${turned.length ? `with ${turned.join(" and ")}` : "at rest"}, ` +
        `so ${relationMetres(miss.missing)} is missing.`,
      "Change the dimensions that size or place these two by the missing distance."));
  }

  /** Warn once for each relation and coordinate of places that no pose of the search reaches. */
  function tellUnread(place: IRelationKinematics.IUnread, index: number): void {
    const key: string = `${index}\0${place.id}`;
    if (unread.has(key)) return;
    unread.add(key);
    const path: readonly (string | number)[] = ["relations", index];
    if (place.type === "unranged")
      issues.warn("model.relation", "missing", path,
        `${place.id} states no range, so the relation is not read over its whole travel.`, place.id,
        `State the range of ${place.id}, or the poses at which the relation holds.`);
    else
      issues.warn("model.relation", "undecided", path,
        `${place.id} may run ahead of ${place.leader}, and the relation is read only where ${place.leader} takes it.`, place.id,
        place.stated
          ? `State the range of ${place.id}, or poses with both ${place.leader} and ${place.id}, to read the relation where it runs ahead.`
          : `Measure the places of ${place.id} ahead of ${place.leader} apart from this relation, because no pose states them.`);
  }
}

function unitNormal(normal: IAutoMovieVector3): IAutoMovieVector3 {
  const { x, y, z } = normal;
  const scale: number = Math.max(Math.abs(x), Math.abs(y), Math.abs(z));
  if (scale === 0 || scale === Infinity)
    throw new RangeError("A plane relation requires a finite nonzero normal");
  const sx: number = x / scale;
  const sy: number = y / scale;
  const sz: number = z / scale;
  const length: number = hypotBinary64(sx, sy, sz);
  if (length === 0)
    throw new RangeError("A plane relation requires a finite nonzero normal");
  return { x: sx / length, y: sy / length, z: sz / length };
}

function singleCarrierBody(thing: IRelationThing): IRelationBody {
  const [first] = thing.bodies;
  if (
    !first ||
    thing.bodies.some(({ joints }) => joints.at(-1) !== first.joints.at(-1))
  )
    throw new RangeError(`The solids of ${thing.name} move against one another, so no single plane moves with them`);
  return first;
}

function clearPlane(
  thing: IRelationThing,
  posed: ILinePose,
  carrier: IRelationBody | null,
  normal: IAutoMovieVector3,
  offset: number,
  least: number,
): IRelationMiss {
  const inverse: IAutoMovieTransform | null = carrier === null
    ? null
    : invertFrame(relationMotion(carrier, posed));
  let clearance: number = Infinity;
  for (const body of thing.bodies) {
    const motion: IAutoMovieTransform = inverse === null
      ? relationMotion(body, posed)
      : compose(inverse, relationMotion(body, posed));
    const { points, radius } = move(body, motion);
    for (const point of points)
      clearance = Math.min(clearance, dot(normal, point) - radius - offset);
  }
  return {
    missing: least - clearance,
    reason: clearance < 0
      ? `reaches ${relationMetres(-clearance)} past`
      : `stands ${relationMetres(clearance)} from`,
  };
}

function above(
  thing: IRelationThing,
  posed: ILinePose,
  least: number,
): IRelationMiss {
  let height: number = Infinity;
  for (const body of thing.bodies) {
    const { points, radius } = move(body, relationMotion(body, posed));
    for (const point of points) height = Math.min(height, point.y - radius);
  }
  return {
    missing: least - height,
    reason: height < 0
      ? `reaches ${relationMetres(-height)} below`
      : `stands ${relationMetres(height)} above`,
  };
}

function move(
  { points, radius }: IRelationPlaced,
  by: IAutoMovieTransform,
): IRelationPlaced {
  return {
    points: points.map(
      preparePoint({ position: by.translation, rotation: by.rotation }),
    ),
    radius,
  };
}

function reach(thing: IRelationThing): number {
  let most: number = 0;
  for (const { points, radius } of thing.bodies)
    for (const { x, y, z } of points as readonly IAutoMovieVector3[])
      most =
        Math.max(most, Math.abs(x) + radius, Math.abs(y) + radius, Math.abs(z) + radius);
  return most;
}

function label(thing: IAutoMovieModelRelation.Thing): string {
  return typeof thing === "string"
    ? thing
    : "part" in thing
      ? `the ${thing.end} end of ${thing.part}`
      : thing.site;
}
