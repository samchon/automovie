import type { AutoMovieEnginePhysicalDisturbanceFollow } from "../../physics/AutoMovieEnginePhysicalDisturbanceFollow";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { preparePhysicalDisturbanceFollowSwingAt } from "./preparePhysicalDisturbanceFollowSwingAt";

describe("preparePhysicalDisturbanceFollowSwingAt", () => {
  const swing = (limb: number, start: number, x: number): AutoMovieEnginePhysicalDisturbanceFollow.ISwing => ({
    limb,
    start,
    end: start + 0.4,
    from: { position: { x: 0, z: 0 }, velocity: { x: 0, z: 0 } },
    to: { x, z: 0 },
    at: () => ({ position: { x, z: 0 }, velocity: { x: 0, z: 0 } }),
  });
  const at = preparePhysicalDisturbanceFollowSwingAt(
    [swing(0, 0, 1), swing(1, 0.2, 2), swing(0, 1, 3)],
    0,
    "left",
  );

  test("reads the limb's latest started swing", () => {
    assert.equal(at(0).position.x, 1);
    assert.equal(at(0.9).position.x, 1);
    assert.equal(at(1).position.x, 3);
    assert.equal(at(5).position.x, 3);
  });

  test("refuses a time before the limb's first swing", () => {
    assert.throws(() => at(-0.1), /No swing of left/);
    assert.throws(
      () => preparePhysicalDisturbanceFollowSwingAt([swing(1, 0, 1)], 0, "left")(2),
      /No swing of left/,
    );
  });
});
