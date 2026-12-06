import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareSurfaceGround } from "./prepareSurfaceGround";

describe("prepareSurfaceGround", () => {
  test("reads a declared height rule", () => {
    assert.equal(prepareSurfaceGround({ height: { kind: "constant", value: 1.5 } })(7, -3), 1.5);
  });

  test("falls back to the two-anchor ramp, the level anchor and the datum", () => {
    // A ramp rising 1 m over 4 m of x: halfway along it reads 0.5 m above 2 m.
    const ramp = prepareSurfaceGround({ anchor: { x: 0, y: 2, z: 0 }, rampTo: { x: 4, y: 3, z: 0 } });
    assert.equal(ramp(2, 5), 2.5);
    assert.equal(prepareSurfaceGround({ anchor: { x: 0, y: 2, z: 0 } })(9, 9), 2);
    assert.equal(prepareSurfaceGround({})(9, 9), 0);
  });
});
