import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { fromHeading } from "./fromHeading";
import { heading } from "./heading";

describe("fromHeading", () => {
  test("faces +Z at 0° and +X at 90°", () => {
    assert.deepStrictEqual(fromHeading(0), { x: 0, y: 0, z: 1 });
    const east = fromHeading(90);
    assert.equal(east.x, 1);
    assert.ok(Math.abs(east.z) <= 1e-16);
  });

  test("reads back its heading", () => {
    assert.ok(Math.abs(heading(fromHeading(-135)) + 135) <= 1e-12);
  });
});
