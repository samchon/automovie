import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IAutoMovieQuaternion } from "@automovie/interface";

import type { IMotionKeyClock } from "../key-clock/IMotionKeyClock";
import { prepareMotionKeyClock } from "../prepareMotionKeyClock";
import type { IMotionKeySourcePaths } from "./IMotionKeySourcePaths";
import { prepareMotionKeyRotation } from "./prepareMotionKeyRotation";

const paths: IMotionKeySourcePaths = {
  value: (k: number): string => `values[${k}]`,
  interpolation: (k: number): string => `interpolation[${k}]`,
};
const quarter: IAutoMovieQuaternion = { x: 0, y: Math.SQRT1_2, z: 0, w: Math.SQRT1_2 };

function clock(times: number[]): IMotionKeyClock {
  const prepared = prepareMotionKeyClock(times, (i: number): string => `times[${i}]`, "times.length", true);
  assert.ok(prepared.success);
  return prepared.value;
}

describe("prepareMotionKeyRotation", () => {
  test("refuses a zero or infinite quaternion by its path", () => {
    for (const [value, scale] of [[{ x: 0, y: 0, z: 0, w: 0 }, 0], [{ x: Infinity, y: 0, z: 0, w: 1 }, Infinity]] as const) {
      const refused = prepareMotionKeyRotation(
        clock([0, 1]),
        { type: "rotation", values: [quarter, value], interpolation: [{ type: "stop" }, { type: "stop" }] },
        paths,
      );
      assert.ok("success" in refused);
      assert.deepEqual([refused.type, refused.axis, refused.value], ["domain", "values[1]", scale]);
    }
  });

  test("aligns opposite signs into one hemisphere and holds a constant orientation at rest", () => {
    const negative: IAutoMovieQuaternion = { x: 0, y: -Math.SQRT1_2, z: 0, w: -Math.SQRT1_2 };
    const keyed = prepareMotionKeyRotation(
      clock([2, 3, 7]),
      { type: "rotation", values: [quarter, negative, quarter], interpolation: [{ type: "pass" }, { type: "pass" }, { type: "pass" }] },
      paths,
    );
    assert.ok(!("success" in keyed));
    assert.deepEqual(keyed.prepared.segments.map((segment) => segment.speedBound), [0, 0]);
    const held = keyed.prepared.at(3);
    assert.ok(Math.abs(held.y - quarter.y) <= 1e-15 && Math.abs(held.w - quarter.w) <= 1e-15);
    assert.deepEqual(keyed.prepared.rate(5), { x: 0, y: 0, z: 0 });
  });

  test("withholds a moving general pass span's rate but keeps zero at holds", () => {
    const keyed = prepareMotionKeyRotation(
      clock([0, 1, 2]),
      {
        type: "rotation",
        values: [{ x: 0, y: 0, z: 0, w: 1 }, quarter, { x: 0, y: 1, z: 0, w: 0 }],
        interpolation: [{ type: "pass" }, { type: "pass" }, { type: "pass" }],
      },
      paths,
    );
    assert.ok(!("success" in keyed));
    assert.equal(keyed.prepared.rate(0.5), undefined);
    assert.equal(keyed.prepared.rate(1), undefined);
    assert.deepEqual(keyed.prepared.rate(-1), { x: 0, y: 0, z: 0 });
    assert.equal(keyed.prepared.peak(0), undefined);
  });
});
