import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanConicSectionFrame } from "./humanConicSectionFrame";

describe("humanConicSectionFrame", () => {
  test("finds the nearest extreme on each side of an anchor, wrapping the ring", () => {
    const layout = {
      mirror: false,
      anchors: [
        { kind: "u" as const },
        { kind: "f" as const, feature: "convex" as const },
        { kind: "m" as const },
        { kind: "v" as const },
        { kind: "f" as const, feature: "concave" as const },
      ],
    };
    assert.deepEqual(humanConicSectionFrame(1, layout), [0, 3]);
    assert.deepEqual(humanConicSectionFrame(4, layout), [3, 0]);
  });

  test("refuses a layout without an extreme", () => {
    assert.throws(
      () => humanConicSectionFrame(0, { mirror: false, anchors: [{ kind: "m" }, { kind: "f", feature: "convex" }] }),
      /frame: no anchor of the ring of 2 qualifies/,
    );
  });
});
