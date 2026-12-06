import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { transverse } from "./transverse";

describe("transverse", () => {
  test("drops the offset's component along the passage axis", () => {
    assert.deepEqual(
      transverse({ x: 3, y: 5, z: 7 }, { x: 1, y: 1, z: 1 }, { x: 0, y: 0, z: 1 }),
      { x: 2, y: 4, z: 0 },
    );
  });

  test("leaves an offset already across the axis unchanged", () => {
    assert.deepEqual(
      transverse({ x: 0, y: 2, z: 0 }, { x: 0, y: 0, z: 0 }, { x: 1, y: 0, z: 0 }),
      { x: 0, y: 2, z: 0 },
    );
  });
});
