import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { attachedPhysicalDisturbanceForm } from "./attachedPhysicalDisturbanceForm";

describe("attachedPhysicalDisturbanceForm", () => {
  const middle = { origin: { x: 0, z: 0 }, forward: { x: 1, z: 0 } };
  const soles = {
    left: { origin: { x: 0, z: 0.1 }, forward: { x: 1, z: 0 } },
    right: { origin: { x: 0, z: -0.1 }, forward: { x: 1, z: 0 } },
  };

  test("reads the frame each attachment names", () => {
    assert.equal(attachedPhysicalDisturbanceForm("midFeet", middle, soles), middle);
    assert.equal(attachedPhysicalDisturbanceForm("left", middle, soles), soles.left);
    assert.equal(attachedPhysicalDisturbanceForm("right", middle, soles), soles.right);
  });
});
