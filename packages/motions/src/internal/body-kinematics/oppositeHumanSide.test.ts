import { assert, test } from "../../../../../test/src/support/unit";
import { oppositeHumanSide } from "./oppositeHumanSide";

test("swaps the sides and is its own inverse", () => {
  assert.equal(oppositeHumanSide("left"), "right");
  assert.equal(oppositeHumanSide("right"), "left");
  for (const side of ["left", "right"] as const)
    assert.equal(oppositeHumanSide(oppositeHumanSide(side)), side);
});
