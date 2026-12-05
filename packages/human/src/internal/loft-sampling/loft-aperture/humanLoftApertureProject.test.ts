import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftApertureProject } from "./humanLoftApertureProject";

describe("humanLoftApertureProject", () => {
  test("reads a point's components along the lateral and up directions", () => {
    assert.deepEqual(humanLoftApertureProject([0, 0, 1], [0, 1, 0], [7, 2, -3]), [-3, 2]);
    assert.deepEqual(humanLoftApertureProject([0.6, 0.8, 0], [-0.8, 0.6, 0], [5, 0, 4]), [3, -4]);
  });
});
