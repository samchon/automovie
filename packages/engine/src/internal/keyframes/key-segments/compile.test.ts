import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionKeyClock } from "../key-clock/IMotionKeyClock";
import { prepareMotionKeyClock } from "../prepareMotionKeyClock";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";
import { compile } from "./compile";

const paths: IMotionKeySourcePaths = {
  value: (k: number): string => `values[${k}]`,
  interpolation: (k: number): string => `interpolation[${k}]`,
};

function clock(times: number[]): IMotionKeyClock {
  const prepared = prepareMotionKeyClock(times, (i: number): string => `times[${i}]`, "times.length", true);
  assert.ok(prepared.success);
  return prepared.value;
}

describe("compile", () => {
  test("bounds a stop span by its keys and estimates its 15/8 slope peak", () => {
    const result = compile(clock([0, 2]), [{ values: [0, 4], interpolation: [{ type: "stop" }, { type: "stop" }] }], paths, true);
    assert.ok(result.success);
    const [span] = result.spans;
    assert.deepEqual(span!.hulls[0]!.range, { low: 0, high: 4 });
    // The quintic's rate controls are [0, 0, 5Δ/T, 0, 0]: its bound is 10 and its peak 15/4.
    assert.equal(span!.speedBound, 10);
    assert.equal(span!.peak, 15 / 4);
  });

  test("omits only the peak estimate when asked", () => {
    const result = compile(clock([0, 2]), [{ values: [0, 4], interpolation: [{ type: "stop" }, { type: "stop" }] }], paths, false);
    assert.ok(result.success);
    assert.equal(result.spans[0]!.peak, undefined);
    assert.equal(result.spans[0]!.speedBound, 10);
  });

  test("refuses an infinite value and an infinite authored velocity by their paths", () => {
    const value = compile(clock([0, 1]), [{ values: [0, Infinity], interpolation: [{ type: "stop" }, { type: "stop" }] }], paths, true);
    assert.ok(!value.success);
    assert.deepEqual([value.type, value.axis, value.value], ["domain", "values[1]", Infinity]);
    const velocity = compile(
      clock([0, 1]),
      [{ axis: "z", values: [0, 1], interpolation: [{ type: "stop" }, { type: "velocity", velocity: -Infinity }] }],
      paths,
      true,
    );
    assert.ok(!velocity.success);
    assert.deepEqual([velocity.type, velocity.axis], ["domain", "interpolation[1].velocity.z"]);
  });

  test("refuses a non-monotone authored velocity with its feasible range", () => {
    const result = compile(
      clock([0, 1, 2]),
      [{ values: [0, 1, 0], interpolation: [{ type: "stop" }, { type: "velocity", velocity: 2, after: 1 }, { type: "stop" }] }],
      paths,
      true,
    );
    assert.ok(!result.success);
    assert.equal(result.type, "velocity");
    assert.equal(result.axis, "interpolation[1].after");
    assert.equal(result.feasible?.minimum, -3);
    assert.equal(result.feasible?.maximum, 0);
  });

  test("ignores an infinite velocity on a side no segment reads", () => {
    const result = compile(
      clock([0, 1]),
      [{ values: [0, 1], interpolation: [{ type: "velocity", velocity: Infinity, after: 1 }, { type: "stop" }] }],
      paths,
      true,
    );
    assert.ok(result.success);
  });
});
