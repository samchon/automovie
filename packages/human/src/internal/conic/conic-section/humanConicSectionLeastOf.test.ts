import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionLeastOf } from "./humanConicSectionLeastOf";

describe("humanConicSectionLeastOf", () => {
  test("reads a uniform least at every arc and none when the layout sets none", () => {
    assert.equal(humanConicSectionLeastOf({ mirror: false, anchors: [], least: 0.2 }, 5), 0.2);
    assert.equal(humanConicSectionLeastOf({ mirror: false, anchors: [] }, 0), undefined);
  });

  test("reads an arc's own least from a per-arc list", () => {
    assert.equal(humanConicSectionLeastOf({ mirror: false, anchors: [], least: [0.1, 0.4] }, 1), 0.4);
  });

  test("refuses an arc the per-arc list does not reach", () => {
    assert.throws(
      () => humanConicSectionLeastOf({ mirror: false, anchors: [], least: [0.1, 0.4] }, 2),
      /lists 2 least shoulders and has no arc 2/,
    );
  });
});
