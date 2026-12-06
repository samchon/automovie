import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { project } from "./project";

describe("project", () => {
  test("removes the component along a unit normal", () => {
    assert.deepEqual(project({ x: 1, y: 2, z: 3 }, { x: 0, y: 1, z: 0 }), { x: 1, y: 0, z: 3 });
  });

  test("leaves a vector in the plane unchanged and is idempotent", () => {
    const n = { x: 0.6, y: 0, z: 0.8 };
    const once = project({ x: 1, y: 1, z: 1 }, n);
    assert.ok(Math.abs(once.x * n.x + once.z * n.z) < 1e-15);
    const twice = project(once, n);
    assert.ok(Math.abs(twice.x - once.x) + Math.abs(twice.y - once.y) + Math.abs(twice.z - once.z) < 1e-15);
  });
});
