import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_CONIC_SECTION_EDGE } from "./HUMAN_CONIC_SECTION_EDGE";
import { humanConicSectionClamp } from "./humanConicSectionClamp";

describe("humanConicSectionClamp", () => {
  test("keeps a share inside the model's bounds and confines one outside them to the nearer bound", () => {
    assert.deepEqual([0.5, 0.2, 0.9].map(humanConicSectionClamp), [0.5, 0.2, 0.9]);
    assert.deepEqual([0, -3, 1, 4].map(humanConicSectionClamp), [
      HUMAN_CONIC_SECTION_EDGE,
      HUMAN_CONIC_SECTION_EDGE,
      1 - HUMAN_CONIC_SECTION_EDGE,
      1 - HUMAN_CONIC_SECTION_EDGE,
    ]);
  });
});
