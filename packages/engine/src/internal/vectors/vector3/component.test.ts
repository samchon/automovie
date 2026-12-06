import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { component } from "./component";

describe("component", () => {
  test("reads x, y and z at axes 0, 1 and 2", () => {
    const a = { x: 7, y: 8, z: 9 };
    assert.deepStrictEqual([0, 1, 2].map((axis) => component(a, axis)), [7, 8, 9]);
  });
});
