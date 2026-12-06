import { AutoMovieEngineGravity } from "@automovie/engine";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readHumanForceResistedOffset } from "./readHumanForceResistedOffset";

describe("readHumanForceResistedOffset", () => {
  test("shifts the centre of pressure by the pull's moment over the body's weight", () => {
    // 50 N at 1 m against 50 kg under 10 m/s²: 0.1 m.
    assert.equal(readHumanForceResistedOffset({ mass: 50, force: 50, height: 1, edge: 0.2, gravity: 10 }), 0.1);
    // Standard gravity by default.
    const shift: number | null = readHumanForceResistedOffset({ mass: 50, force: 50, height: 1, edge: 0.2 });
    assert.ok(shift !== null && Math.abs(shift - 1 / AutoMovieEngineGravity.STANDARD) < 1e-15);
  });

  test("resists up to the support edge and breaks beyond it", () => {
    assert.equal(readHumanForceResistedOffset({ mass: 50, force: 50, height: 1, edge: 0.1, gravity: 10 }), 0.1);
    assert.equal(readHumanForceResistedOffset({ mass: 50, force: 50, height: 1, edge: 0.09, gravity: 10 }), null);
  });
});
