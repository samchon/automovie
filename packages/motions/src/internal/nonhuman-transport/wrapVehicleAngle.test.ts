import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { wrapVehicleAngle } from "./wrapVehicleAngle";

describe("wrapVehicleAngle", () => {
  test("keeps angles already in (-180, 180]", () => {
    for (const degrees of [0, 45, -179, 179.5, 180]) assert.equal(wrapVehicleAngle(degrees), degrees);
  });

  test("maps -180 onto the closed end, 180", () => {
    assert.equal(wrapVehicleAngle(-180), 180);
    assert.equal(wrapVehicleAngle(540), 180);
  });

  test("subtracts whole turns, whatever their count and sign", () => {
    const cases: [number, number][] = [
      [190, -170],
      [-190, 170],
      [360, 0],
      [725, 5],
      [-725, -5],
    ];
    for (const [degrees, expected] of cases) assert.equal(wrapVehicleAngle(degrees), expected);
  });
});
