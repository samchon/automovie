import { nclose } from "../../../../../../tooling/test-runner/src/support/numeric/nclose";
import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";

import type { IStrokeKnot } from "./IStrokeKnot";
import { prepareStrokeRate } from "./prepareStrokeRate";

const still = (resistance: number): IStrokeKnot => ({ velocity: { x: 0, y: 0, z: 0 }, resistance });

describe("prepareStrokeRate", () => {
  test("returns the speed as the travel rate and quadratic drag against it", () => {
    const rate = prepareStrokeRate([0, 1, 2], [[still(0.5)], [still(0.5)], [still(0.5)]], { x: 1, y: 0, z: 0 });
    for (const [t, speed] of [
      [0.3, 2],
      [1.4, -2],
      [0.7, 0],
    ] as const) {
      const { dx } = rate(t, [9, speed], null);
      assert.equal(dx[0], speed);
      // a = -k |v| v along the heading.
      assert.ok(nclose(dx[1]!, -0.5 * Math.abs(speed) * speed, 1e-12), `${t}`);
    }
  });

  test("interpolates each segment's resistance and prescribed velocity linearly over its span", () => {
    const backward: IStrokeKnot = { velocity: { x: -1, y: 0, z: 0 }, resistance: 1 };
    const rate = prepareStrokeRate([0, 1], [[still(0)], [backward]], { x: 1, y: 0, z: 0 });
    // At t = 0.5 the segment moves back at 0.5 m/s: a body gliding forward at 0.5 m/s holds it still in the water.
    assert.ok(nclose(rate(0.5, [0, 0.5], null).dx[1]!, 0, 1e-12));
    // At rest at t = 0.25, the segment sweeps back at 0.25 m/s against a 0.25 resistance: thrust forward.
    assert.ok(nclose(rate(0.25, [0, 0], null).dx[1]!, 0.25 * 0.25 * 0.25, 1e-12));
  });

  test("sums the segments and keeps only the drag along the heading", () => {
    const lateral: IStrokeKnot = { velocity: { x: 1, y: 0, z: 0 }, resistance: 2 };
    const rate = prepareStrokeRate([0, 1], [[lateral, still(1)], [lateral, still(1)]], { x: 0, y: 0, z: 1 });
    // A sideways segment velocity with no travel pushes nothing along +Z.
    assert.ok(nclose(rate(0.5, [0, 0], null).dx[1]!, 0, 1e-12));
    // With travel, both segments resist: the still one by -1·v·|v|, the lateral one by -2·|(1, 0, v)|·v.
    const v: number = 0.6;
    const expected: number = -1 * v * v - 2 * Math.hypot(1, v) * v;
    assert.ok(nclose(rate(0.5, [0, v], null).dx[1]!, expected, 1e-12));
  });
});
