import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { EnvironmentFault } from "./EnvironmentFault";
import { environmentFaults } from "./environmentFaults";

describe("environmentFaults", (): void => {
  test("flattens deeply nested aggregates iteratively in declared order without stack overflow", (): void => {
    const first = new EnvironmentFault(["entries", "a"], "first");
    const last = new EnvironmentFault([], "deepest", { kind: "range", minimum: 1, maximum: 2, unit: "m" }, "adjust", 3);
    let nested: unknown = last;
    for (let i: number = 0; i < 20000; ++i)
      nested = new AggregateError([nested]);
    const root = new AggregateError([
      first,
      new AggregateError([new Error("middle")]),
      nested,
    ]);
    const fallback = ["entries", "b", "content"] as const;
    const list: EnvironmentFault[] = environmentFaults(root, fallback);
    assert.equal(list.length, 3);
    assert.equal(list[0], first);
    assert.deepEqual(list[1]!.segments, fallback);
    assert.equal(list[1]!.message, "middle");
    assert.deepEqual(list[2]!.segments, fallback);
    assert.equal(list[2]!.message, "deepest");
    assert.deepEqual(list[2]!.feasible, last.feasible);
    assert.equal(list[2]!.fix, "adjust");
    assert.equal(list[2]!.measured, 3);
  });

  test("preserves explicit segments, empty fallback, and rethrows unknown values", (): void => {
    const empty = new EnvironmentFault([], "bare");
    assert.equal(environmentFaults(empty, [])[0], empty);
    const tagged = new EnvironmentFault(["own"], "kept");
    assert.equal(environmentFaults(tagged, ["fallback"])[0], tagged);
    const sentinel = { code: "unknown" };
    assert.throws(() => environmentFaults(new AggregateError([sentinel]), ["fallback"]), (err: unknown) => err === sentinel);
  });
});
