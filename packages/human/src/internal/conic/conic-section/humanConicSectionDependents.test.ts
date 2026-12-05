import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionDependents } from "./humanConicSectionDependents";

describe("humanConicSectionDependents", () => {
  test("lists the median and inflection anchors by increasing level, a missing level reading 1", () => {
    assert.deepEqual(
      humanConicSectionDependents({
        mirror: false,
        anchors: [
          { kind: "u" },
          { kind: "m", level: 3 },
          { kind: "i" },
          { kind: "v" },
          { kind: "m", level: 2 },
          { kind: "f", feature: "convex" },
          { kind: "i", level: 1 },
        ],
      }),
      [2, 6, 4, 1],
    );
  });

  test("lists none for a layout of extremes and features only", () => {
    assert.deepEqual(
      humanConicSectionDependents({ mirror: false, anchors: [{ kind: "u" }, { kind: "f", feature: "concave" }] }),
      [],
    );
  });
});
