import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionRestLayout } from "./IMotionRestLayout";
import { prepareMotionRestTrapezoid } from "./prepareMotionRestTrapezoid";

describe("prepareMotionRestTrapezoid", () => {
  test("reaches the rate cap exactly at D = v^2 / a with no cruise", () => {
    const layout: IMotionRestLayout = prepareMotionRestTrapezoid(4, 2, 1);
    assert.equal(layout.accelerating, 2);
    assert.equal(layout.cruising, 0);
    assert.equal(layout.peak, 2);
  });

  test("cruises the remainder at the rate cap: D 10, v 2, a 1 cruises (10 - 4) / 2 = 3 s", () => {
    const layout: IMotionRestLayout = prepareMotionRestTrapezoid(10, 2, 1);
    assert.equal(layout.accelerating, 2);
    assert.equal(layout.cruising, 3);
    assert.equal(layout.peak, 2);
  });

  test("peaks at sqrt(D a) for a triangle short of the rate cap", () => {
    const layout: IMotionRestLayout = prepareMotionRestTrapezoid(1, 2, 1);
    assert.equal(layout.accelerating, 1);
    assert.equal(layout.cruising, 0);
    assert.equal(layout.peak, 1);
    assert.equal(layout.phase(1).value, 0.5);
  });

  test("samples the phase as uniform acceleration a t^2 / 2", () => {
    assert.deepEqual(prepareMotionRestTrapezoid(10, 2, 1).phase(1.5), {
      value: 1.125,
      rate: 1.5,
      acceleration: 1,
    });
  });
});
