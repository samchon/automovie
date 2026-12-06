import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { scale } from "./scale";

describe("scale", () => {
  test("multiplies every component", () => {
    assert.deepStrictEqual(scale({ x: 1, y: -2, z: 0.5 }, -2), { x: -2, y: 4, z: -1 });
  });
});
