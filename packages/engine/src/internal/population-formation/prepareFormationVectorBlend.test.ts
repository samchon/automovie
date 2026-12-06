import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { prepareFormationVectorBlend } from "./prepareFormationVectorBlend";

describe("prepareFormationVectorBlend", () => {
  const blend = prepareFormationVectorBlend({ x: 1, y: -2, z: 0.1 }, { x: 5, y: 2, z: 0.7 });

  test("returns each end exactly", () => {
    assert.deepEqual(blend(0), { x: 1, y: -2, z: 0.1 });
    assert.deepEqual(blend(1), { x: 5, y: 2, z: 0.7 });
  });

  test("moves every axis by the same share", () => {
    const middle = blend(0.5);
    assert.equal(middle.x, 3);
    assert.equal(middle.y, 0);
    assert.ok(Math.abs(middle.z - 0.4) < 1e-15);
  });
});
