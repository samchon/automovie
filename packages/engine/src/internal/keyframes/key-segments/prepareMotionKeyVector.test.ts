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
import { prepareMotionKeyVector } from "./prepareMotionKeyVector";

describe("prepareMotionKeyVector", () => {
  test("moves along the stop quintic with a box and a joint speed bound", () => {
    const keyed = prepareMotionKeyVector(
      clock([0, 1]),
      { type: "vector", values: [{ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 }], interpolation: [{ type: "stop" }, { type: "stop" }] },
      paths,
    );
    assert.ok(!("success" in keyed));
    const segment = keyed.prepared.segments[0]!;
    assert.deepEqual([segment.box.low, segment.box.high], [{ x: 0, y: 0, z: 0 }, { x: 3, y: 4, z: 0 }]);
    // Rate controls 5Δ per axis: the bound is 5·|Δ| = 25 and the peak 15/8·|Δ|.
    assert.equal(segment.speedBound, 25);
    assert.equal(keyed.prepared.peak(0), 75 / 8);
    assert.deepEqual(keyed.prepared.at(0.5), { x: 1.5, y: 2, z: 0 });
  });

  test("routes each axis's authored velocity and after rate to its own lane", () => {
    const keyed = prepareMotionKeyVector(
      clock([0, 1, 2]),
      {
        type: "vector",
        values: [{ x: 0, y: 0, z: 0 }, { x: 1, y: -1, z: 0 }, { x: 2, y: -2, z: 0 }],
        interpolation: [
          { type: "stop" },
          { type: "velocity", velocity: { x: 1, y: -1, z: 0 }, after: { x: 2, y: -2, z: 0 } },
          { type: "stop" },
        ],
      },
      paths,
    );
    assert.ok(!("success" in keyed));
    assert.deepEqual(keyed.prepared.rateBefore(1), { x: 1, y: -1, z: 0 });
    assert.deepEqual(keyed.prepared.rate(1), { x: 2, y: -2, z: 0 });
  });

  test("names the refused axis", () => {
    const refused = prepareMotionKeyVector(
      clock([0, 1]),
      {
        type: "vector",
        values: [{ x: 0, y: 0, z: 0 }, { x: 0, y: 0, z: 0 }],
        interpolation: [{ type: "stop" }, { type: "velocity", velocity: { x: 0, y: 1, z: 0 } }],
      },
      paths,
    );
    assert.ok("success" in refused);
    assert.deepEqual([refused.type, refused.axis], ["velocity", "interpolation[1].velocity.y"]);
  });
});
