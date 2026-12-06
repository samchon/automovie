import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionKeyClock } from "../key-clock/IMotionKeyClock";
import { prepareMotionKeyClock } from "../prepareMotionKeyClock";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";

const paths: IMotionKeySourcePaths = {
  value: (k: number): string => `values[${k}]`,
  interpolation: (k: number): string => `interpolation[${k}]`,
};

function clock(times: number[]): IMotionKeyClock {
  const prepared = prepareMotionKeyClock(times, (i: number): string => `times[${i}]`, "times.length", true);
  assert.ok(prepared.success);
  return prepared.value;
}
import { prepareMotionKeyScalar } from "./prepareMotionKeyScalar";

describe("prepareMotionKeyScalar", () => {
  test("unwraps degrees along the short arc, a half-turn tie positive", () => {
    const keyed = prepareMotionKeyScalar(
      clock([0, 1, 2]),
      { type: "scalar", angle: true, values: [170, -170, 10], interpolation: [{ type: "stop" }, { type: "stop" }, { type: "stop" }] },
      paths,
    );
    assert.ok(!("success" in keyed));
    // -170 is 20° past 170, then 10 is 180° from 190 and takes the positive tie.
    assert.deepEqual([keyed.prepared.at(1), keyed.prepared.at(2)], [190, 370]);
  });

  test("reads values, rates and the within proof of its spans", () => {
    const keyed = prepareMotionKeyScalar(
      clock([0, 2]),
      { type: "scalar", values: [0, 4], interpolation: [{ type: "stop" }, { type: "stop" }] },
      paths,
    );
    assert.ok(!("success" in keyed));
    assert.deepEqual([keyed.prepared.at(-1), keyed.prepared.at(1), keyed.prepared.at(3)], [0, 2, 4]);
    assert.equal(keyed.prepared.rate(1), 3.75);
    assert.deepEqual(keyed.prepared.segments[0]!.range, { low: 0, high: 4 });
    assert.equal(keyed.prepared.within({ low: 0, high: 4 }).within, true);
    assert.equal(keyed.prepared.within({ low: 0, high: 3 }).within, false);
    assert.equal(keyed.prepared.peak(0), 15 / 4);
  });

  test("refuses an infinite angle before unwrapping", () => {
    const refused = prepareMotionKeyScalar(
      clock([0, 1]),
      { type: "scalar", angle: true, values: [0, -Infinity], interpolation: [{ type: "stop" }, { type: "stop" }] },
      paths,
    );
    assert.ok("success" in refused);
    assert.deepEqual([refused.type, refused.axis], ["domain", "values[1]"]);
  });
});
