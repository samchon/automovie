import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { launchAimPoint } from "./launchAimPoint";

const FRAME = {
  position: { x: 1, y: 2, z: 3 },
  // A half turn about y maps (x, y, z) to (-x, y, -z).
  rotation: { x: 0, y: 1, z: 0, w: 0 },
};
const SPHERE = { radius: 0.1, centre: { x: 0.5, y: 0.25, z: 1 } };

describe("launchAimPoint", () => {
  test("aims a sphere's turned centre for the aims that reach a point", () => {
    for (const kind of ["target", "angle", "speed"] as const)
      assert.deepEqual(launchAimPoint(FRAME, SPHERE, kind), { x: 0.5, y: 2.25, z: 2 }, kind);
  });

  test("aims the frame's origin without a sphere or for an aim of its own velocity", () => {
    assert.equal(launchAimPoint(FRAME, undefined, "target"), FRAME.position);
    assert.equal(launchAimPoint(FRAME, SPHERE, "velocity"), FRAME.position);
  });
});
