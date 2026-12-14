import { nclose } from "@automovie/config";
import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieExpression } from "@automovie/interface";

import { prepareInterpolateExpression } from "./prepareInterpolateExpression";

describe("prepareInterpolateExpression", () => {
  test("binds intensity at preparation and admits a changed key on the next preparation", () => {
    let reads: number = 0;
    let intensity: number = 1;
    const key: IAutoMovieExpression = {
      preset: "happy",
      get intensity(): number {
        ++reads;
        return intensity;
      },
      blendshapes: null,
    };
    const first: ReturnType<typeof prepareInterpolateExpression> =
      prepareInterpolateExpression(key, null);
    intensity = 0.5;
    const second: ReturnType<typeof prepareInterpolateExpression> =
      prepareInterpolateExpression(key, null);
    assert.ok(nclose(first(0.75)!.intensity, 0.25, 1e-15));
    assert.ok(nclose(second(0.5)!.intensity, 0.25, 1e-15));
    assert.ok(nclose(first(0.25)!.intensity, 0.75, 1e-15));
    assert.equal(reads, 2);
  });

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
