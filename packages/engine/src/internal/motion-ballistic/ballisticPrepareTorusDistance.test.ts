import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { ballisticPrepareTorusDistance } from "./ballisticPrepareTorusDistance";

describe("ballisticPrepareTorusDistance", (): void => {
  // A hoop ring: major radius 0.225 m, tube 0.01 m, horizontal, at 3.05 m.
  const distance = ballisticPrepareTorusDistance({
    centre: { x: 0, y: 3.05, z: 0 },
    axis: { x: 0, y: 2, z: 0 },
    major: 0.225,
    minor: 0.01,
  });

  test("is minus the tube radius on the tube's centre circle", (): void => {
    assert.ok(Math.abs(distance({ x: 0.225, y: 3.05, z: 0 }) + 0.01) <= 1e-15);
  });

  test("is the axial clearance less the tube radius at the ring's centre", (): void => {
    // rho = 0, h = 0: sqrt(R^2) - r.
    assert.ok(Math.abs(distance({ x: 0, y: 3.05, z: 0 }) - (0.225 - 0.01)) <= 1e-15);
  });

  test("measures a point above the tube along the axis direction", (): void => {
    // Directly above the tube circle by 0.3 m: 0.3 - r, whatever the axis length.
    assert.ok(Math.abs(distance({ x: 0, y: 3.35, z: 0.225 }) - 0.29) <= 1e-12);
  });
});
