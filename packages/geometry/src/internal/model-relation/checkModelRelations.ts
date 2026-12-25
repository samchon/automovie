import type {
  IAutoMovieModelReader,
  IAutoMovieModelRelation,
  IAutoMovieModelRepeat,
  IAutoMovieTransform,
  IAutoMovieVector3,
} from "@automovie/interface";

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
import type { IRelationMiss } from "./IRelationMiss";
import type { IRelationName } from "./IRelationName";
import type { IRelationPlaced } from "./IRelationPlaced";
import type { IRelationThing } from "./IRelationThing";
import { prepareRelationApart } from "./prepareRelationApart";
import { relationCarrier } from "./relationCarrier";
import { relationInside } from "./relationInside";
import { relationMetres } from "./relationMetres";
import { relationMotion } from "./relationMotion";
import { relationNames } from "./relationNames";
import { relationOn } from "./relationOn";
import { relationStates } from "./relationStates";
import { relationThing } from "./relationThing";

/**
 * Tell every declared relation that the built model breaks, once for each
 * pair of names, at the pose where the most is missing. It is asked at the poses
 * that it states, or else at those of {@link relationStates}.
 *
 * A relation holds when no more is missing than the coordinates of both things
 * can part by rounding.
 *
 * @param indices Ordinals of the relations in the declaration, where some were dropped.
 */
export function checkModelRelations(
  record: IModelRecord, relations: readonly IAutoMovieModelRelation[],
  repeats: readonly IAutoMovieModelRepeat[], issues: ModelIssues, indices?: readonly number[],
): void {
  if (!relations.length) return;
  const state: ReturnType<typeof modelState> = modelState(record);
  const pose: ReturnType<typeof poseModel> = poseModel(record);
  const parts: Set<string> = new Set(
    record.features.map(({ source }) => source.path[0]),
  );
  const copies: ReturnType<typeof relationNames> = relationNames(
    repeats,
    (part) => parts.has(part),
  );
  const things: Map<string, IRelationThing> = new Map();
  for (const [i, relation] of relations.entries()) {
    const index: number = indices?.[i] ?? i;
    try {
      check(relation, index);
    } catch (error) {
      issues.collect(error, "model.relation", ["relations", index]);
    }
  }

  function check(relation: IAutoMovieModelRelation, index: number): void {
    const least: number = (relation.type === "apart" || relation.type === "above" ? relation.distance : relation.margin) ??
      0;
    if (least < 0)
      throw new RangeError("A relation cannot ask for a negative distance");
    const first: readonly IRelationName[] = relation.things.flatMap(names);
    if (relation.type === "above") {
      for (const { thing } of first) {
        const a: IRelationThing = find(thing);
        judge(relation, index, a, null, (posed) => above(a, posed, least));
      }
      return;
    }
    if (relation.type === "apart") {
      const seen: Set<string> = new Set();
      const second: readonly IRelationName[] = relation.from.flatMap(names);
      for (const { thing } of first) for (const { thing: other } of second) {
        const one: string = JSON.stringify(thing);
        const two: string = JSON.stringify(other);
        const pair: string = one < two ? `${one},${two}` : `${two},${one}`;
        if (one === two || seen.has(pair)) continue;
        seen.add(pair);
        const a: IRelationThing = find(thing);
        const b: IRelationThing = find(other);
        judge(relation, index, a, b, prepareRelationApart(a, b, least));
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
      const a: IRelationThing = find(thing);
      const b: IRelationThing = find(own.thing);
      const carrier: ReturnType<typeof relationCarrier> = relationCarrier(b);
      judge(relation, index, a, b, (posed, near) => {
        const inverse: IAutoMovieTransform = invertFrame(
          relationMotion(carrier.body, posed),
        );
        const placed: readonly IRelationPlaced[] = a.bodies.map((body) =>
          move(body, compose(inverse, relationMotion(body, posed))),
        );
        return relation.type === "inside"
          ? relationInside(carrier, placed, least)
          : relationOn(carrier, placed, least, near);
      });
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

  function find(thing: IAutoMovieModelRelation.Thing): IRelationThing {
    const key: string = JSON.stringify(thing);
    let found: IRelationThing | undefined = things.get(key);
    if (!found) things.set(key, found = relationThing(record, thing));
    return found;
  }

  function judge(
    { poses }: IAutoMovieModelRelation, index: number, a: IRelationThing, b: IRelationThing | null, measure: (
      posed: ILinePose,
      near: number,
    ) => IRelationMiss,
  ): void {
    const near: number = weldDistance(Math.max(reach(a), b ? reach(b) : 0));
    let worst: { readonly miss: IRelationMiss; readonly at: IAutoMovieModelReader.IState } | undefined;
    const states: readonly IAutoMovieModelReader.IState[] = poses?.length
      ? poses.map((stands) =>
          Object.fromEntries(stands.map(({ joint, at }) => [joint, at])),
        )
      : relationStates(record, a, b);
    for (const at of states) {
      const miss: IRelationMiss = measure(pose(state(at)), near);
      if (!worst || miss.missing > worst.miss.missing) worst = { miss, at };
    }
    const { miss, at } = worst!;
    if (miss.missing <= near) return;
    const turned: readonly string[] = Object.entries(at).filter(([, row]) => row.some(Boolean))
      .map(([id, row]) => `${id} at ${row.join(", ")}`);
    issues.errors.push(familyFinding("model.relation", "range", ["relations", index], miss.missing,
      `${a.name} ${miss.reason} ${b ? b.name : "what carries the model"} ${turned.length ? `with ${turned.join(" and ")}` : "at rest"}, ` +
        `so ${relationMetres(miss.missing)} is missing.`,
      "Change the dimensions that size or place these two by the missing distance."));
  }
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
