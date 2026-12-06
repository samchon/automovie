import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { GestureJointAngles } from "./GestureJointAngles";
import { preparePattern } from "./preparePattern";

describe("preparePattern", () => {
  test("nods the head on a raised cosine: rest at the cycle's ends, deepest at its middle", () => {
    const nod: ReturnType<typeof preparePattern> = preparePattern("nod", 2, 1, false);
    const deepest: number = nod({}, 0.25, 1).head![0];
    assert.ok(deepest !== 0);
    assert.deepEqual(nod({}, 0, 1).head!.map(Math.abs), [0, 0, 0]);
    assert.ok(Math.abs(nod({}, 0.125, 1).head![0] - deepest / 2) < 1e-12);
    assert.ok(Math.abs(nod({}, 0.5, 1).head![0]) < 1e-12);
  });

  test("shakes the head by its twist alone and rests at the stroke's ends", () => {
    const shake: ReturnType<typeof preparePattern> = preparePattern("shakeHead", 3, 1, false);
    assert.deepEqual(shake({}, 0, 1).head!.map(Math.abs), [0, 0, 0]);
    const mid: readonly [number, number, number] = shake({}, 0.5 - 1 / 12, 1).head!;
    assert.equal(Math.abs(mid[0]), 0);
    assert.equal(Math.abs(mid[1]), 0);
    assert.ok(mid[2] !== 0);
  });

  test("raises both girdles equally in a shrug and holds it through the stroke", () => {
    const shrug: ReturnType<typeof preparePattern> = preparePattern("shrug", 1, 1, false);
    const at: GestureJointAngles = shrug({}, 0.3, 1);
    assert.deepEqual(at.leftShoulder, at.rightShoulder);
    assert.deepEqual(shrug({}, 0.8, 1), at);
  });

  test("squares and slumps both girdles alike", () => {
    for (const kind of ["squareShoulders", "slump"] as const) {
      const at: GestureJointAngles = preparePattern(kind, 1, 1, false)({}, 0.5, 1);
      assert.deepEqual(at.leftShoulder, at.rightShoulder);
      assert.ok(at.chest !== undefined);
    }
  });

  test("scales linearly with the envelope times the extent", () => {
    const full: GestureJointAngles = preparePattern("chinLift", 1, 1, false)({}, 0.5, 1);
    const half: GestureJointAngles = preparePattern("chinLift", 1, 0.5, false)({}, 0.5, 1);
    const quarter: GestureJointAngles = preparePattern("chinLift", 1, 0.5, false)({}, 0.5, 0.5);
    assert.ok(Math.abs(half.head![0] - full.head![0] / 2) < 1e-12);
    assert.ok(Math.abs(quarter.head![0] - full.head![0] / 4) < 1e-12);
  });

  test("adds onto the record's angles when additive", () => {
    const set: GestureJointAngles = preparePattern("chinLift", 1, 1, false)({}, 0.5, 1);
    const added: GestureJointAngles = preparePattern("chinLift", 1, 1, true)(
      { head: [1, 2, 3] },
      0.5,
      1,
    );
    assert.deepEqual(added.head, [set.head![0] + 1, set.head![1] + 2, set.head![2] + 3]);
  });

  test("leaves the record unchanged for a kind it does not move directly", () => {
    const joints: GestureJointAngles = { head: [1, 2, 3] };
    for (const kind of ["wave", "point", "bow", "clap"] as const)
      assert.deepEqual(preparePattern(kind, 2, 1, true)(joints, 0.5, 1), { head: [1, 2, 3] });
  });
});
