import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { position } from "./position";

describe("position", () => {
  test("reads the translation column", () => {
    assert.deepEqual(
      position([1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11, 12, -1.5, 2.25, 7, 1]),
      { x: -1.5, y: 2.25, z: 7 },
    );
  });
});
