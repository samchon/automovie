import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_CONIC_SECTION_EDGE } from "./HUMAN_CONIC_SECTION_EDGE";
import { HUMAN_CONIC_SECTION_FAIR } from "./HUMAN_CONIC_SECTION_FAIR";
import { humanConicSectionBoundedShoulder } from "./humanConicSectionBoundedShoulder";

describe("humanConicSectionBoundedShoulder", () => {
  test("keeps a shoulder between the arc's least and the fair bound", () => {
    assert.equal(humanConicSectionBoundedShoulder(0.5, 0.3), 0.5);
    assert.equal(humanConicSectionBoundedShoulder(0.2, 0.3), 0.3);
    assert.equal(humanConicSectionBoundedShoulder(0.95, 0.3), HUMAN_CONIC_SECTION_FAIR);
  });

  test("clamps to the model edge first, so a least below it reads the edge", () => {
    assert.equal(humanConicSectionBoundedShoulder(0, 0), HUMAN_CONIC_SECTION_EDGE);
  });

  test("lets the fair bound win over a least above it", () => {
    assert.equal(humanConicSectionBoundedShoulder(0.5, 0.9), HUMAN_CONIC_SECTION_FAIR);
  });
});
