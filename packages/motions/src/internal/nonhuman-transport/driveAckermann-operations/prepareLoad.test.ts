import { AutoMovieEngineGravity } from "@automovie/engine";
import type { IAutoMovieVehicleAckermann } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "node:test";

import { prepareLoad } from "./prepareLoad";

const CAR: IAutoMovieVehicleAckermann = {
  type: "ackermann",
  wheelbase: 2.7,
  track: 1.5,
  rear: 0,
  column: "column",
  ratio: 15,
  lock: 35,
  wheels: [],
};

describe("prepareLoad", () => {
  test("decelerates by g rolling + drag v^2 while moving (SAE J1263)", () => {
    const load = prepareLoad({ ...CAR, resistance: { rolling: 0.01, drag: 0.0004 } });
    // At 20 m/s: 0.01 g + 0.0004 x 400 = 0.0981 + 0.16 m/s^2.
    assert.ok(Math.abs(load(20) - (0.01 * AutoMovieEngineGravity.STANDARD + 0.16)) <= 1e-15);
    assert.equal(load(-20), load(20));
  });

  test("has no load at rest or without a stated resistance", () => {
    assert.equal(prepareLoad({ ...CAR, resistance: { rolling: 0.01, drag: 0.0004 } })(0), 0);
    assert.equal(prepareLoad(CAR)(20), 0);
  });
});
