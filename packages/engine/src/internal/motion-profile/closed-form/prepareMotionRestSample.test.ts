import type { IAutoMovieMotionProfile } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import type { IMotionRestLayout } from "./IMotionRestLayout";
import { prepareMotionRestJerkLimited } from "./prepareMotionRestJerkLimited";
import { prepareMotionRestSample } from "./prepareMotionRestSample";
import { prepareMotionRestTrapezoid } from "./prepareMotionRestTrapezoid";

describe("prepareMotionRestSample", () => {
  test("holds the rests outside the move", () => {
    const at = prepareMotionRestSample(prepareMotionRestTrapezoid(10, 2, 1), 1, 11);
    assert.deepEqual(at(-1), { value: 1, rate: 0, acceleration: 0 });
    assert.deepEqual(at(7), { value: 11, rate: 0, acceleration: 0 });
  });

  test("cruises at the peak after the phase covers half its rate times its length", () => {
    const at = prepareMotionRestSample(prepareMotionRestTrapezoid(10, 2, 1), 0, 10);
    assert.deepEqual(at(3), { value: 4, rate: 2, acceleration: 0 });
  });

  test("mirrors the braking phase: x(t) + x(T - t) = from + to and x'(t) = x'(T - t)", () => {
    const layout: IMotionRestLayout = prepareMotionRestJerkLimited(10, 2, 1, 1);
    const at = prepareMotionRestSample(layout, 5, -5);
    const total: number = 2 * layout.accelerating + layout.cruising;
    for (const t of [0.4, 1.3, 2.6, 3.5]) {
      const early: IAutoMovieMotionProfile.IState = at(t);
      const late: IAutoMovieMotionProfile.IState = at(total - t);
      assert.ok(Math.abs(early.value + late.value) < 1e-12);
      assert.ok(Math.abs(early.rate - late.rate) < 1e-12);
      assert.ok(Math.abs(early.acceleration + late.acceleration) < 1e-12);
    }
  });

  test("signs the move toward a smaller target", () => {
    const at = prepareMotionRestSample(prepareMotionRestTrapezoid(10, 2, 1), 5, -5);
    assert.deepEqual(at(1), { value: 4.5, rate: -1, acceleration: -1 });
    assert.deepEqual(at(3.5), { value: 0, rate: -2, acceleration: 0 });
  });
});
