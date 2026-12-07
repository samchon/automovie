import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { humanFixtureBody } from "../test/motions/humanFixtureBody";
import { prepareStandStance } from "../foot-support/prepareStandStance";
import { prepareSeatedLumbarTransfer } from "./prepareSeatedLumbarTransfer";

describe("prepareSeatedLumbarTransfer", async () => {
  const body = await humanFixtureBody("m-average");
  const transfer = prepareSeatedLumbarTransfer(body);
  const standing = prepareStandStance(body)({ x: 0, y: 0, z: 0 }, 0, {});

  test("moves nothing to the thorax when the lumbar spine is not flexed", () => {
    assert.equal(transfer({ ...standing, joints: { ...standing.joints, spine: [0, 0, 0] } }), 0);
    assert.equal(transfer({ ...standing, joints: { ...standing.joints, spine: [-10, 0, 0] } }), 0);
  });

  test("moves at most the lumbar flexion, and nothing when the thighs leave the spine clear", () => {
    const moved = transfer({ ...standing, joints: { ...standing.joints, spine: [25, 0, 0] } });
    assert.ok(moved >= 0 && moved <= 25);
    // Standing, the thighs hang below the lumbar collider, so it never presses into them.
    assert.equal(moved, 0);
  });
});
