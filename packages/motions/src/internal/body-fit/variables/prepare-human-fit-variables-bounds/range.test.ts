import { AutoMovieEngineDefaultHumanoidRom } from "@automovie/engine";
import { assert, describe, test } from "../../../../../../../tooling/test-runner/src/support/unit";
import { range } from "./range";

describe("range", () => {
  test("leaves a place and a heading unbounded", () => {
    for (const span of [
      range({ kind: "place", axis: "y" }),
      range({ kind: "heading", axis: "roll" }),
    ]) {
      assert.deepEqual(span, { min: -Infinity, max: Infinity });
    }
  });

  test("reads an angle's axis as flexion, abduction and twist in turn", () => {
    const joint = AutoMovieEngineDefaultHumanoidRom.leftUpperLeg!;
    assert.equal(range({ kind: "angle", bone: "leftUpperLeg", axis: 0 }), joint.flexion ?? null);
    assert.equal(range({ kind: "angle", bone: "leftUpperLeg", axis: 1 }), joint.abduction ?? null);
    assert.equal(range({ kind: "angle", bone: "leftUpperLeg", axis: 2 }), joint.twist ?? null);
  });
});
