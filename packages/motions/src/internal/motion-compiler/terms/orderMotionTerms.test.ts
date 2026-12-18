import type {
  AutoMovieHumanoidBone,
  IAutoMovieDependencyError,
  IAutoMovieResult,
} from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import type { IMotionTerm } from "./IMotionTerm";
import type { IMotionTermOrder } from "./IMotionTermOrder";
import { orderMotionTerms } from "./orderMotionTerms";

type Term = Pick<IMotionTerm, "bones" | "props" | "reads">;

/** A term that moves `bones` and `props` and reads the rest. */
function term(
  bones: readonly AutoMovieHumanoidBone[],
  read: readonly AutoMovieHumanoidBone[] = [],
  entities: readonly string[] = [],
  props?: readonly string[],
): Term {
  return { bones, props, reads: { bones: read, entities } };
}

/** The stated places of the terms in the groups a query returns. */
function terms(
  { groups }: IMotionTermOrder,
  query: IAutoMovieResult<readonly number[], IAutoMovieDependencyError, null>,
): readonly (readonly number[])[] {
  assert.ok(query.success);
  return query.value.map((group: number): readonly number[] => groups[group]!);
}

const arm: AutoMovieHumanoidBone[] = ["leftUpperArm", "leftLowerArm", "leftHand"];
const leg: AutoMovieHumanoidBone[] = ["leftUpperLeg", "leftLowerLeg", "leftFoot"];

test("an arm and a leg follow the pelvis that carries them, though stated first", (): void => {
  const order: IMotionTermOrder = orderMotionTerms([
    term(arm, ["hips", "chest"]),
    term(["chest"], ["hips"]),
    term(leg, ["hips"]),
    term(["hips"], [], ["boat"]),
  ]);
  assert.deepEqual(terms(order, order.plan.select([0])), [[3], [1], [0]]);
  assert.deepEqual(terms(order, order.plan.select([2])), [[3], [2]]);
});

/* Drake `dependency_tracker_test.cc`, `HandBuiltDependencies.Notify`. */
test("a change marks exactly the terms that depend on it", (): void => {
  const order: IMotionTermOrder = orderMotionTerms([
    term(["hips"], [], ["floor"]),
    term(["chest"], ["hips"]),
    term(arm, ["chest"], ["cup"], ["spoon"]),
    term(leg, ["hips"]),
    term(["rightHand"], [], ["spoon"]),
    term(["head"], [], ["bird"]),
  ]);
  assert.deepEqual(terms(order, order.plan.affected([5])), [[5]]);
  assert.deepEqual(terms(order, order.plan.affected([2])), [[2], [4]]);
  assert.deepEqual(terms(order, order.plan.affected([1])), [[1], [2], [4]]);
  assert.deepEqual(
    terms(order, order.plan.affected([0])),
    [[0], [1], [2], [3], [4]],
  );
});

test("terms that read each other become one group, which keeps its place in the order", (): void => {
  const order: IMotionTermOrder = orderMotionTerms([
    term(["head"], ["leftHand"]),
    term(arm, ["hips"]),
    term(["hips"], ["leftHand"]),
    term(["chest"]),
  ]);
  assert.deepEqual(order.groups, [[0], [1, 2], [3]]);
  assert.deepEqual(terms(order, order.plan.select([0])), [[1, 2], [0]]);
  assert.deepEqual(terms(order, order.plan.affected([1])), [[1, 2], [0]]);
});

test("a term that reads what it moves itself, and one with no reads, stand alone", (): void => {
  const order: IMotionTermOrder = orderMotionTerms([
    term(["hips"], ["hips"], ["cart"], ["cart"]),
    term(["head"]),
  ]);
  assert.deepEqual(order.groups, [[0], [1]]);
  assert.deepEqual(orderMotionTerms([]).groups, []);
});
