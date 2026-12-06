import { assert, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { provisional } from "./provisional";

test("varies only by scatter, with no skill trend", () => {
  const range = provisional("turn", 12, "degrees", "no study of a slapped head's turn");
  assert.equal(range.novice, range.elite);
  assert.equal(range.key, "give.turn");
});

test("puts a time on the timing axis and a size on none", () => {
  assert.equal(provisional("stroke", 0.08, "s", "x").axis, "timing");
  assert.equal("axis" in provisional("turn", 12, "degrees", "x"), false);
});
