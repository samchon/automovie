import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareVehicleWheelTravel } from "./prepareVehicleWheelTravel";

const AXIS = { x: 1, y: 0, z: 0 };

describe("prepareVehicleWheelTravel", () => {
  test("passes an unwrapped angle to a continuous joint as it is", () => {
    assert.equal(prepareVehicleWheelTravel({ type: "continuous", axis: AXIS })(1000), 1000);
  });

  test("passes it to a revolute joint narrower than a turn as it is", () => {
    const travel = prepareVehicleWheelTravel({ type: "revolute", axis: AXIS, limit: { type: "range", min: -90, max: 90 } });
    assert.equal(travel(200), 200);
  });

  test("wraps it into a whole-turn revolute range from its lower bound", () => {
    const travel = prepareVehicleWheelTravel({ type: "revolute", axis: AXIS, limit: { type: "range", min: -180, max: 180 } });
    assert.equal(travel(190), -170);
    assert.equal(travel(-190), 170);
    assert.equal(travel(-180), -180);
    assert.equal(travel(540), -180);
  });
});
