import type { IAutoMovieQuadraticState } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { readQuadraticInteriorStepLength } from "./readQuadraticInteriorStepLength";

describe("readQuadraticInteriorStepLength", () => {
  // Row 0 is a zero-cone row, so its decreasing entries never limit the step.
  const state: IAutoMovieQuadraticState = {
    x: new Float64Array(0),
    s: Float64Array.of(0, 2),
    z: Float64Array.of(0, 4),
    tau: 1,
    kappa: 2,
  };
  const step = (s: number, z: number, tau: number, kappa: number): IAutoMovieQuadraticState => ({
    x: new Float64Array(0),
    s: Float64Array.of(-100, s),
    z: Float64Array.of(-100, z),
    tau,
    kappa,
  });

  test("takes a full step when nothing decreases to zero within it", () => {
    assert.equal(readQuadraticInteriorStepLength(state, step(1, 1, 1, 1), 1), 1);
  });

  test("stops at the first orthant entry to reach zero", () => {
    assert.equal(readQuadraticInteriorStepLength(state, step(-4, -16, 1, 1), 1), 0.25);
  });

  test("stops at the first homogeneous scalar to reach zero", () => {
    assert.equal(readQuadraticInteriorStepLength(state, step(1, 1, -4, 1), 1), 0.25);
    assert.equal(readQuadraticInteriorStepLength(state, step(1, 1, 1, -8), 1), 0.25);
  });
});
