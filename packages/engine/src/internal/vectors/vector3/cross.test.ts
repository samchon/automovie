import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { cross } from "./cross";

describe("cross", () => {
  test("follows the right-hand rule", () => {
    assert.deepStrictEqual(cross({ x: 1, y: 0, z: 0 }, { x: 0, y: 1, z: 0 }), {
      x: 0,
      y: 0,
      z: 1,
    });
    assert.deepStrictEqual(cross({ x: 0, y: 0, z: 1 }, { x: 1, y: 0, z: 0 }), {
      x: 0,
      y: 1,
      z: 0,
    });
  });

  test("expands as (a_y b_z − a_z b_y, a_z b_x − a_x b_z, a_x b_y − a_y b_x)", () => {
    assert.deepStrictEqual(cross({ x: 1, y: 2, z: 3 }, { x: 4, y: 5, z: 6 }), {
      x: -3,
      y: 6,
      z: -3,
    });
  });
});
