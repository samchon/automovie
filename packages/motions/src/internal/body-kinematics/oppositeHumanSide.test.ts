import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";
import { oppositeHumanSide } from "./oppositeHumanSide";

test("swaps the sides and is its own inverse", () => {
  assert.equal(oppositeHumanSide("left"), "right");
  assert.equal(oppositeHumanSide("right"), "left");
  for (const side of ["left", "right"] as const)
    assert.equal(oppositeHumanSide(oppositeHumanSide(side)), side);
});
