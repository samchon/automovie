import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { vclose } from "../../../../../tooling/test-runner/src/support/numeric/vclose";
import { prepareWithinCone } from "./prepareWithinCone";

const axis = { x: 1, y: 0, z: 0 };

describe("prepareWithinCone", () => {
  test("keeps a direction inside the cone", () => {
    const inside = { x: Math.cos(0.4), y: Math.sin(0.4), z: 0 };
    assert.equal(prepareWithinCone(30)(inside, axis), inside);
  });

  test("turns a direction outside the cone onto its edge in their common plane", () => {
    const held = prepareWithinCone(30)({ x: 0, y: 0, z: -1 }, axis);
    assert.ok(vclose(held, { x: Math.cos(Math.PI / 6), y: 0, z: -0.5 }, 1e-15));
  });

  test("keeps every direction for a half-turn cone and one opposite the axis", () => {
    const behind = { x: -1, y: 0, z: 0 };
    assert.equal(prepareWithinCone(180)(behind, axis), behind);
    // Straight behind, the direction and the axis name no common plane.
    assert.equal(prepareWithinCone(30)(behind, axis), behind);
  });
});
