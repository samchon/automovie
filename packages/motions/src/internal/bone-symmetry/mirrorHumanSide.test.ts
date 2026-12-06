import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { mirrorHumanSide } from "./mirrorHumanSide";

describe("mirrorHumanSide", () => {
  test("takes each side to the other, and back", () => {
    assert.equal(mirrorHumanSide("left"), "right");
    assert.equal(mirrorHumanSide("right"), "left");
    assert.equal(mirrorHumanSide(mirrorHumanSide("left")), "left");
  });
});
