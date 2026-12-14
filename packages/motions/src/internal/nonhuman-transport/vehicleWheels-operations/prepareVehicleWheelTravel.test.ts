import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector3 } from "@automovie/interface";


import { prepareVehicleWheelTravel } from "./prepareVehicleWheelTravel";

test("wraps a full-turn revolute wheel into the turn measured from its lower limit", () => {
  const travel = prepareVehicleWheelTravel({
    type: "revolute",
    axis: { x: 1, y: 0, z: 0 },
    limit: { type: "range", min: -90, max: 270 },
  });

  assert.deepEqual([-450, -91, -90, 269, 270, 360, 720].map(travel), [
    -90,
    269,
    -90,
    269,
    -90,
    0,
    0,
  ]);
});

test("leaves continuous and sub-turn joints unwrapped", () => {
  const axis: IAutoMovieVector3 = { x: 1, y: 0, z: 0 };
  const continuous = prepareVehicleWheelTravel({ type: "continuous", axis });
  const limited = prepareVehicleWheelTravel({
    type: "revolute",
    axis,
    limit: { type: "range", min: -90, max: 269 },
  });

  assert.equal(continuous(630), 630);
  assert.equal(limited(630), 630);
});
