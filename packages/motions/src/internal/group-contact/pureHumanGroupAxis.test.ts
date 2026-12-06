import type { IAutoMovieMotionHumanPreparedCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";

import { pureHumanGroupAxis } from "./pureHumanGroupAxis";

/** Two linear cells about y, each origin a turn about y. */
const curve = (patch: Partial<IAutoMovieMotionHumanPreparedCurve> = {}): IAutoMovieMotionHumanPreparedCurve => ({
  times: [0, 1, 2],
  width: 3,
  degree: 1,
  coefficients: [0, 0, 0.1, 0.2, 0, 0, 0, 0, 0.3, 0, 0, 0],
  origins: [0, 0.6, 0, 0.8, 0, -0.28, 0, 0.96],
  ...patch,
});

describe("pureHumanGroupAxis", () => {
  test("accepts a curve whose origins and polynomials all turn about the one axis", () => {
    assert.equal(pureHumanGroupAxis(curve(), 1), true);
  });

  test("rejects it about any other axis", () => {
    assert.equal(pureHumanGroupAxis(curve(), 0), false);
    assert.equal(pureHumanGroupAxis(curve(), 2), false);
  });

  test("rejects a stray polynomial term, a stray origin component or absent origins", () => {
    const stray: number[] = [...curve().coefficients];
    stray[10] = 1e-9; // cell 1, z
    assert.equal(pureHumanGroupAxis(curve({ coefficients: stray }), 1), false);
    assert.equal(pureHumanGroupAxis(curve({ origins: [0, 0.6, 0, 0.8, 1e-9, -0.28, 0, 0.96] }), 1), false);
    const { origins: _, ...bare } = curve();
    assert.equal(pureHumanGroupAxis(bare, 1), false);
  });
});
