import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_CONIC_SECTION_EDGE } from "./HUMAN_CONIC_SECTION_EDGE";
import { humanConicSectionAlong } from "./humanConicSectionAlong";

describe("humanConicSectionAlong", () => {
  test("places a run's first feature at its share of the whole chord", () => {
    assert.equal(humanConicSectionAlong(0, 0.25), 0.25);
  });

  test("places a later feature at its share of the chord remaining after the one before", () => {
    assert.equal(humanConicSectionAlong(0.5, 0.5), 0.75);
    assert.equal(humanConicSectionAlong(humanConicSectionAlong(0.5, 0.5), 0.5), 0.875);
  });

  test("clamps the share to the model's bounds", () => {
    assert.equal(humanConicSectionAlong(0, 0), HUMAN_CONIC_SECTION_EDGE);
    assert.equal(humanConicSectionAlong(0.5, 2), 0.5 + 0.5 * (1 - HUMAN_CONIC_SECTION_EDGE));
  });
});
