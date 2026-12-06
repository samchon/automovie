import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { stationaryPhysicalIcpController } from "./stationaryPhysicalIcpController";

describe("stationaryPhysicalIcpController", () => {
  test("is stationary below a squared norm of (1e-10)^2", () => {
    assert.equal(stationaryPhysicalIcpController({ x: 0, y: 0 }), true);
    assert.equal(stationaryPhysicalIcpController({ x: 6e-11, y: 6e-11 }), true);
    assert.equal(stationaryPhysicalIcpController({ x: 1.1e-10, y: 0 }), false);
    assert.equal(stationaryPhysicalIcpController({ x: 0, y: -0.5 }), false);
  });
});
