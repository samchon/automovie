import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { upwardNormal } from "./upwardNormal";

describe("upwardNormal", () => {
  test("normalizes an upward vector", () => {
    assert.deepEqual(upwardNormal(0, 3, 4), { x: 0, y: 0.6, z: 0.8 });
    assert.deepEqual(upwardNormal(0, 2, 0), { x: 0, y: 1, z: 0 });
  });

  test("keeps the vertical component positive and the horizontal zeros unsigned", () => {
    const steep = upwardNormal(-1, 1e-320, 0)!;
    assert.equal(steep.x, -1);
    assert.ok(steep.y > 0);
    assert.ok(Object.is(upwardNormal(-0, 1, -0)!.x, 0));
  });

  test("reads null for a zero or infinite vector", () => {
    assert.equal(upwardNormal(0, 0, 0), null);
    assert.equal(upwardNormal(Infinity, 1, 0), null);
  });
});
