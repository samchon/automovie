import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { addScaled } from "./addScaled";

describe("addScaled", () => {
  test("adds the second vector scaled", () => {
    assert.deepStrictEqual(
      addScaled({ x: 1, y: 2, z: 3 }, { x: 2, y: -4, z: 0.5 }, 0.5),
      { x: 2, y: 0, z: 3.25 },
    );
  });
});
