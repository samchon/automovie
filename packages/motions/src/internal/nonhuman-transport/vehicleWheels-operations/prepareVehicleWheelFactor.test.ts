import assert from "node:assert/strict";
import { test } from "vitest";


import type { IVehicleRollGridInput } from "../vehicleRoll-operations/IVehicleRollGridInput";
import { prepareVehicleWheelFactor } from "./prepareVehicleWheelFactor";

test("scales wheel distance by its turning radius and retains the grade's rise", () => {
  const factor: (state: IVehicleRollGridInput) => number = prepareVehicleWheelFactor(
    0,
    { x: 2, y: 0, z: 0 },
  );
  const turn: IVehicleRollGridInput = {
    distance: 1,
    curvature: 0.25,
    grade: 0,
    reverse: false,
    speed: 2,
  };

  // The root's radius is 4 m. This wheel is 2 m inside the forward
  // turn and 2 m farther out when the body is reversed.
  assert.equal(factor(turn), 0.5);
  assert.equal(factor({ ...turn, reverse: true }), 1.5);
  assert.equal(factor({ ...turn, curvature: 0, grade: 1 }), 1);
  // A 45 degree grade splits the root's squared travel equally into run and rise.
  assert.ok(Math.abs(factor({ ...turn, grade: 1 }) - Math.sqrt(5 / 8)) <= 1e-12);
});
