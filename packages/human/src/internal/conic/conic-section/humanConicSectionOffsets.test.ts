import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionOffsets } from "./humanConicSectionOffsets";

describe("humanConicSectionOffsets", () => {
  test("gives an extreme two fields, a median one, a feature three and a median-line extreme one", () => {
    assert.deepEqual(
      humanConicSectionOffsets({
        mirror: false,
        anchors: [
          { kind: "u", guide: true, mid: true },
          { kind: "m", level: 1 },
          { kind: "v", guide: true },
          { kind: "f", feature: "convex" },
          { kind: "i", level: 2 },
          { kind: "u" },
        ],
      }),
      { at: [0, 1, 2, 4, 7, 9], shoulders: 11 },
    );
  });

  test("starts the shoulders at zero for no anchors", () => {
    assert.deepEqual(humanConicSectionOffsets({ mirror: false, anchors: [] }), { at: [], shoulders: 0 });
  });
});
