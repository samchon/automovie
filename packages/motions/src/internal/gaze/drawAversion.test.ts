import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { AVERSION_SHARES } from "./AVERSION_SHARES";
import { drawAversion } from "./drawAversion";

test("maps each share's slice of the unit draw to its direction, lower bound inclusive", () => {
  let from: number = 0;
  for (const [direction, share] of AVERSION_SHARES) {
    assert.equal(drawAversion(from), direction);
    assert.equal(drawAversion(from + share / 2), direction);
    from += share;
  }
});

test("falls back to the most common aversion past the shares' sum", () => {
  assert.equal(drawAversion(1), "right");
});
