import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { compareCodeUnits } from "./compareCodeUnits";

test("returns zero only for identical code-unit sequences", () => {
  assert.equal(compareCodeUnits("", ""), 0);
  assert.equal(compareCodeUnits("shot", "shot"), 0);
  // U+00E9 and e + U+0301 render alike but differ as code units.
  assert.notEqual(compareCodeUnits("é", "é"), 0);
});

test("orders by the first differing code unit, case included", () => {
  // "B" is 0x42 and "a" is 0x61.
  assert.equal(compareCodeUnits("B", "a"), -1);
  assert.equal(compareCodeUnits("a", "B"), 1);
  // 0xE9 exceeds "e" (0x65) at index 0.
  assert.equal(compareCodeUnits("é", "é"), 1);
});

test("sorts a shared prefix before the longer string", () => {
  assert.equal(compareCodeUnits("", "a"), -1);
  assert.equal(compareCodeUnits("ab", "a"), 1);
});

test("compares surrogate halves, not code points", () => {
  // U+1F600 is D83D DE00; U+FF5E is a single unit above 0xD83D.
  assert.equal(compareCodeUnits("\u{1F600}", "～"), -1);
});

test("sorts by code units as an Array.prototype.sort comparator", () => {
  assert.deepEqual(["b.1", "B", "a", "b-1", "A"].sort(compareCodeUnits), ["A", "B", "a", "b-1", "b.1"]);
});
