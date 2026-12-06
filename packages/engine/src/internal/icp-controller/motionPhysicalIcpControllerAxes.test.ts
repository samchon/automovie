import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { motionPhysicalIcpControllerAxes } from "./motionPhysicalIcpControllerAxes";

describe("motionPhysicalIcpControllerAxes", () => {
  test("runs x along the rate and y a quarter turn to its left", () => {
    assert.deepEqual(motionPhysicalIcpControllerAxes({ x: 3, y: 4 }), {
      x: { x: 0.6, y: 0.8 },
      y: { x: -0.8, y: 0.6 },
    });
  });

  test("returns the same frame for any positive scale of the rate", () => {
    assert.deepEqual(motionPhysicalIcpControllerAxes({ x: 0, y: 0.002 }), motionPhysicalIcpControllerAxes({ x: 0, y: 7 }));
  });
});
