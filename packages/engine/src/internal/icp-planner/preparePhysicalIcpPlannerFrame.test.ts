import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalIcpPlannerFrame } from "./preparePhysicalIcpPlannerFrame";

describe("preparePhysicalIcpPlannerFrame", () => {
  const soles = {
    left: { origin: { x: 1, z: 0 }, forward: { x: 0, z: 1 } },
    right: { origin: { x: -1, z: 0 }, forward: { x: 0, z: 1 } },
  };
  const middle = { origin: { x: 0, z: 0 }, forward: { x: 0, z: 1 } };

  test("selects the frame its attachment names", () => {
    assert.equal(preparePhysicalIcpPlannerFrame("midFeet")(soles, middle), middle);
    assert.equal(preparePhysicalIcpPlannerFrame("left")(soles, middle), soles.left);
    assert.equal(preparePhysicalIcpPlannerFrame("right")(soles, middle), soles.right);
  });
});
