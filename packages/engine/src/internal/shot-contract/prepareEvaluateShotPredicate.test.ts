import type { IAutoMovieShotContractSubjectReader, IAutoMovieShotPredicate } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareEvaluateShotPredicate } from "./prepareEvaluateShotPredicate";

function readerOf(position: (t: number) => number): IAutoMovieShotContractSubjectReader {
  return { prepareSpatial: () => (t: number) => ({ x: position(t), y: 0, z: 0 }) } as unknown as IAutoMovieShotContractSubjectReader;
}

function predicate(operator: string, value: number, tolerance: number): IAutoMovieShotPredicate {
  return { kind: "position", subject: "a", axis: "x", operator, value, tolerance } as unknown as IAutoMovieShotPredicate;
}

describe("prepareEvaluateShotPredicate", (): void => {
  test("== passes within the tolerance, inclusive", (): void => {
    const evaluate = prepareEvaluateShotPredicate(readerOf((t) => t), predicate("==", 1, 0.5));
    assert.deepEqual([0.5, 1.5, 1.6].map((t) => evaluate(t).passed), [true, true, false]);
  });

  test("<= and >= widen their bound by the tolerance", (): void => {
    const atMost = prepareEvaluateShotPredicate(readerOf((t) => t), predicate("<=", 1, 0.25));
    const atLeast = prepareEvaluateShotPredicate(readerOf((t) => t), predicate(">=", 1, 0.25));
    assert.deepEqual([1.25, 1.5].map((t) => atMost(t).passed), [true, false]);
    assert.deepEqual([0.75, 0.5].map((t) => atLeast(t).passed), [true, false]);
  });

  test("reports the measured value with the predicate", (): void => {
    const p: IAutoMovieShotPredicate = predicate("==", 0, 0);
    assert.deepEqual(prepareEvaluateShotPredicate(readerOf(() => 2), p)(0), { predicate: p, actual: 2, passed: false });
  });

  test("a reader that throws while preparing or measuring fails with no value", (): void => {
    const p: IAutoMovieShotPredicate = predicate("==", 0, 1);
    const unprepared = { prepareSpatial: () => { throw new Error("no subject"); } } as unknown as IAutoMovieShotContractSubjectReader;
    assert.deepEqual(prepareEvaluateShotPredicate(unprepared, p)(0), { predicate: p, actual: null, passed: false });
    const unmeasured = readerOf(() => { throw new Error("off clip"); });
    assert.deepEqual(prepareEvaluateShotPredicate(unmeasured, p)(0), { predicate: p, actual: null, passed: false });
  });
});
