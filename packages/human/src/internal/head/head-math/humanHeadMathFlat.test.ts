import { assert, test } from "../../../../../../test/src/support/unit";
import { humanHeadMathFlat } from "./humanHeadMathFlat";
import { humanHeadMathJoined } from "./humanHeadMathJoined";

test("A flat head jet joins two equal landmarks by a constant span", () => {
  for (const y of [0, 2.5, 5, 7.5, 10])
    assert.equal(
      humanHeadMathJoined(humanHeadMathFlat(4), humanHeadMathFlat(4), 0, 10, y),
      4,
    );
});

test("A flat head jet makes the joined span level at its landmark", () => {
  const lo = humanHeadMathFlat(0);
  const hi = humanHeadMathFlat(6);
  const e: number = 1e-5;
  const slope: number =
    (humanHeadMathJoined(lo, hi, 0, 10, e) - humanHeadMathJoined(lo, hi, 0, 10, 0)) / e;
  assert.ok(Math.abs(slope) < 1e-6);
});
