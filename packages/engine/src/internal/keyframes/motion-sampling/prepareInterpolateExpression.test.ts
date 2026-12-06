import type { IAutoMovieExpression } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareInterpolateExpression } from "./prepareInterpolateExpression";

describe("prepareInterpolateExpression", () => {
  const happy: IAutoMovieExpression = { preset: "happy", intensity: 0.8, blendshapes: null };

  test("ramps an expression in from neutral and out to it", () => {
    assert.deepEqual(prepareInterpolateExpression(null, happy)(0.25), {
      preset: "happy",
      intensity: 0.2,
      blendshapes: null,
    });
    const fading = prepareInterpolateExpression(happy, null)(0.25)!;
    assert.equal(fading.preset, "happy");
    assert.ok(Math.abs(fading.intensity - 0.6) <= 1e-15);
  });

  test("switches presets at the midpoint instead of blending them", () => {
    const angry: IAutoMovieExpression = { preset: "angry", intensity: 0.5, blendshapes: null };
    const read = prepareInterpolateExpression(happy, angry);
    assert.equal(read(0.49), happy);
    assert.equal(read(0.5), angry);
  });

  test("leaves the expression unset when neither side has one", () => {
    assert.equal(prepareInterpolateExpression(null, null)(0.5), null);
  });
});
