import type { IAutoMovieStepPlanner } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { IStepPlannerSchedule } from "./IStepPlannerSchedule";
import { prepareStepPlannerAt } from "./prepareStepPlannerAt";

const REST: IAutoMovieStepPlanner.IPlacement = {
  point: [0, 0],
  yaw: 0,
  pitch: 0,
  clearance: 0,
};
const STEPPED: IAutoMovieStepPlanner.IPlacement = {
  point: [0.4, 0],
  yaw: 0,
  pitch: 0,
  clearance: 0,
};
const HELD: IAutoMovieStepPlanner.IPlacement = {
  point: [0.4, 0.2],
  yaw: 0,
  pitch: 0,
  clearance: 0,
};

const SCHEDULE: IStepPlannerSchedule = {
  height: 0.1,
  peakPitch: 0,
  bones: ["leftFoot"],
  initial: [REST],
  schedule: [],
  segments: [
    [
      { bone: "leftFoot", kind: "swing", start: 1, end: 2, from: REST, to: STEPPED },
      { bone: "leftFoot", kind: "reserved", start: 3, end: 4, from: STEPPED, to: HELD },
    ],
  ],
};

describe("prepareStepPlannerAt", () => {
  const at = prepareStepPlannerAt(SCHEDULE, "leftFoot");

  test("holds initial placement before the first step and landing placement between steps", () => {
    const before = at(0.5);
    assert.equal(before.phase, "planted");
    assert.equal(before.ratio, 0);
    assert.deepEqual(before.placement, REST);
    before.placement.point[0] = 99;
    assert.deepEqual(at(0.5).placement, REST);

    const between = at(2.5);
    assert.equal(between.phase, "planted");
    assert.equal(between.ratio, 1);
    assert.deepEqual(between.placement, STEPPED);
  });

  test("samples swing lift inside a swing and holds the starting placement during a reservation", () => {
    const midSwing = at(1.5);
    assert.equal(midSwing.phase, "swing");
    assert.ok(Math.abs(midSwing.ratio - 0.5) <= 1e-15);
    assert.ok(Math.abs(midSwing.placement.point[0] - 0.2) <= 1e-15);
    assert.ok(Math.abs(midSwing.placement.clearance - 0.1) <= 1e-15);

    const midReserved = at(3.25);
    assert.equal(midReserved.phase, "reserved");
    assert.ok(Math.abs(midReserved.ratio - 0.25) <= 1e-15);
    assert.deepEqual(midReserved.placement, STEPPED);

    const afterReserved = at(4);
    assert.equal(afterReserved.phase, "planted");
    assert.deepEqual(afterReserved.placement, HELD);
  });

  test("refuses an unknown support bone", () => {
    assert.throws(() => prepareStepPlannerAt(SCHEDULE, "rightFoot"), /Unknown support/);
  });
});
