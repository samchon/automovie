import {
  assert,
  describe,
  test,
} from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { createWardrobeRefusal } from "./createWardrobeRefusal";

describe("createWardrobeRefusal", () => {
  test("classes the refused axis by what the wearer must change", () => {
    for (const [axis, kind] of [
      ["opening", "affordance"],
      ["reach", "reach"],
      ["base", "base"],
      ["site", "parameter"],
      ["prop", "parameter"],
      ["times", "parameter"],
    ] as const) {
      const refusal: AutoMovieMotionHumanRefusal = createWardrobeRefusal(
        axis,
        0.5,
        "why",
      );
      assert.equal(refusal.kind, kind);
      assert.equal(refusal.axis, axis);
    }
  });

  test("reports the refused value and reason with no feasible range", () => {
    const value: readonly number[] = [1, 2];
    const refusal: AutoMovieMotionHumanRefusal = createWardrobeRefusal(
      "reach",
      value,
      "the hood lies beyond the arm",
    );

    assert.equal(refusal.value, value);
    assert.equal(refusal.reason, "the hood lies beyond the arm");
    assert.equal(refusal.feasible, null);
  });
});
