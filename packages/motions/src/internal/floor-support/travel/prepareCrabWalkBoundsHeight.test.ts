import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { AutoMovieMotionHumanRefusal } from "../../../law/AutoMovieMotionHumanRefusal";
import { prepareCrabWalkBoundsHeight } from "./prepareCrabWalkBoundsHeight";

describe("prepareCrabWalkBoundsHeight", () => {
  // A 1.8 m body with 0.9 m hips holds its pelvis from 0.1 statures (0.18 m)
  // to 0.6 hip heights (0.54 m, 0.3 statures).
  const height = prepareCrabWalkBoundsHeight({ stature: 1.8, hipHeight: 0.9 });

  test("converts statures to metres inside the range, its lower end included", () => {
    assert.ok(Math.abs(height(0.2) - 0.36) < 1e-12);
    assert.ok(Math.abs(height(0.1) - 0.18) < 1e-12);
    assert.ok(Math.abs(height(0.29) - 0.522) < 1e-12);
  });

  for (const share of [0.05, 0.31])
    test(`refuses ${share} statures, naming the range in statures`, () => {
      assert.throws(
        () => height(share),
        (error: unknown): boolean =>
          error instanceof AutoMovieMotionHumanRefusal &&
          error.kind === "parameter" &&
          error.axis === "height" &&
          error.value === share &&
          error.feasible?.kind === "range" &&
          error.feasible.minimum === 0.1 &&
          Math.abs(error.feasible.maximum! - 0.3) < 1e-12,
      );
    });
});
