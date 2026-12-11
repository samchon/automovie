import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieShotPredicate } from "@automovie/interface";

import { prepareEvaluateShotPredicate } from "./prepareEvaluateShotPredicate";
import { shotContractDiagnostic } from "./shotContractDiagnostic";

const TIME_PATH = "$shot.contract.durationSeconds";
const missing = shotContractDiagnostic({
  kind: "type",
  path: "$shot.compiled.scene.nodes",
  value: "a",
  expected: "The scene contains the named node.",
  reason: "node \"a\" is absent",
  fix: "Stage the named node.",
});

function readerOf(position: (t: number) => number): Parameters<typeof prepareEvaluateShotPredicate>[0] {
  return {
    prepareSpatial: () => ({
      success: true,
      value: (t) => ({ x: position(t), y: 0, z: 0 }),
    }),
    prepareSpatialPair: () => ({ success: false, value: null, errors: [missing] }),
    prepareJointAngle: () => ({ success: false, value: null, errors: [missing] }),
  };
}

function predicate(operator: IAutoMovieShotPredicate["operator"], value: number, tolerance: number): IAutoMovieShotPredicate {
  return {
    kind: "position",
    subject: { kind: "node", id: "a" },
    axis: "x",
    operator,
    value,
    tolerance,
  };
}

describe("prepareEvaluateShotPredicate", (): void => {
  test("== passes within the tolerance, inclusive", (): void => {
    const evaluate = prepareEvaluateShotPredicate(readerOf((t) => t), predicate("==", 1, 0.5), TIME_PATH);
    assert.deepEqual([0.5, 1.5, 1.6].map((t) => evaluate(t).value.passed), [true, true, false]);
  });

  test("<= and >= widen their bound by the tolerance", (): void => {
    const atMost = prepareEvaluateShotPredicate(readerOf((t) => t), predicate("<=", 1, 0.25), TIME_PATH);
    const atLeast = prepareEvaluateShotPredicate(readerOf((t) => t), predicate(">=", 1, 0.25), TIME_PATH);
    assert.deepEqual([1.25, 1.5].map((t) => atMost(t).value.passed), [true, false]);
    assert.deepEqual([0.75, 0.5].map((t) => atLeast(t).value.passed), [true, false]);
  });

  test("reports the measured value with the predicate", (): void => {
    const p: IAutoMovieShotPredicate = predicate("==", 0, 0);
    const result = prepareEvaluateShotPredicate(readerOf(() => 2), p, TIME_PATH)(0);
    assert.deepEqual(result, { success: true, value: { predicate: p, actual: 2, passed: false } });
  });

  test("unavailable operands or clock fail without a measured value", (): void => {
    const p: IAutoMovieShotPredicate = predicate("==", 0, 1);
    const result = prepareEvaluateShotPredicate({
      ...readerOf(() => 0),
      prepareSpatial: () => ({ success: false, value: null, errors: [missing] }),
    }, p, TIME_PATH)(0);
    assert.deepEqual(result, {
      success: false,
      value: { predicate: p, actual: null, passed: false },
      errors: [missing],
    });
    let reads: number = 0;
    const evaluate = prepareEvaluateShotPredicate(readerOf(() => ++reads), p, TIME_PATH);
    const unmeasured = evaluate(Number.NaN);
    assert.ok(!unmeasured.success);
    assert.deepEqual(unmeasured.value, { predicate: p, actual: null, passed: false });
    assert.deepEqual(
      unmeasured.errors.map(({ kind, path, value }) => [kind, path, value]),
      [["range", TIME_PATH, Number.NaN]],
    );
    assert.equal(reads, 0);
  });
});
