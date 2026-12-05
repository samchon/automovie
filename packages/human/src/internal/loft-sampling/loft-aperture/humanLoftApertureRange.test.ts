import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftApertureRange } from "./humanLoftApertureRange";

describe("humanLoftApertureRange", () => {
  test("reads the margin's lowest and highest height", () => {
    assert.deepEqual(
      humanLoftApertureRange([
        [5, 2, 0],
        [-9, -1.5, 3],
        [0, 7, 0],
      ]),
      [-1.5, 7],
    );
  });

  test("reads an empty margin as the empty range", () => {
    assert.deepEqual(humanLoftApertureRange([]), [Infinity, -Infinity]);
  });
});
