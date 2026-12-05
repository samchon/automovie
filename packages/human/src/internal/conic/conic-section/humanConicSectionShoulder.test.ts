import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { HUMAN_CONIC_SECTION_EDGE } from "./HUMAN_CONIC_SECTION_EDGE";
import { humanConicSectionShoulder } from "./humanConicSectionShoulder";

describe("humanConicSectionShoulder", () => {
  test("bounds a shoulder by the selected arc's least", () => {
    const layout = { mirror: false, anchors: [], least: [0.1, 0.45] };
    assert.equal(humanConicSectionShoulder(0.3, layout, 0), 0.3);
    assert.equal(humanConicSectionShoulder(0.3, layout, 1), 0.45);
  });

  test("reads arc 0 by default and the model edge alone when the layout has no least", () => {
    assert.equal(humanConicSectionShoulder(0.05, { mirror: false, anchors: [], least: [0.2] }), 0.2);
    assert.equal(humanConicSectionShoulder(0.01, { mirror: false, anchors: [] }), HUMAN_CONIC_SECTION_EDGE);
  });
});
