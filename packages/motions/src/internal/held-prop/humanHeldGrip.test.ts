import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { humanHeldGrip } from "./humanHeldGrip";

describe("humanHeldGrip", () => {
  test("grips the prop with its own hand through the whole action", () => {
    assert.deepEqual(humanHeldGrip({ prop: "cup", side: "left" }), {
      part: "leftHand",
      kind: "grip",
      start: 0,
      end: 1,
      support: { kind: "prop", subject: "cup" },
    });
    assert.equal(humanHeldGrip({ prop: "pen", side: "right", site: "barrel" }).part, "rightHand");
  });
});
