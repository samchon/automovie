import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { horizontal } from "./horizontal";

describe("horizontal", () => {
  test("drops the vertical component", () => {
    assert.deepStrictEqual(horizontal({ x: 1, y: 2, z: 3 }), { x: 1, y: 0, z: 3 });
  });
});
