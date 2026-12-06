import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { sideways } from "./sideways";

describe("sideways", (): void => {
  const ankle: IAutoMovieVector3 = { x: 0, y: 0.08, z: 0 };

  test("asks nothing of a foot square under its hip", (): void => {
    assert.equal(sideways({ x: 0, y: 0.9, z: 0 }, ankle, 0, 0), 0);
    assert.equal(sideways({ x: 0, y: 0.9, z: 0 }, ankle, 75, 0), 0);
  });

  test("asks nothing when the hip is not above the ankle", (): void => {
    assert.equal(sideways({ x: 0.5, y: 0.08, z: 0 }, ankle, 0, 0), 0);
  });

  test("rolls a foot under a steep shank just to its ankle range", (): void => {
    // The shank leans 60° across the foot: far past any ankle's roll range.
    const hip: IAutoMovieVector3 = { x: Math.sqrt(3) * 0.4, y: 0.48, z: 0 };
    const extra: number = sideways(hip, ankle, 0, 0);
    assert.ok(extra < 0);
    // Rolling by the extra brings the demand to the range's edge, and no further.
    assert.ok(Math.abs(sideways(hip, ankle, 0, extra)) < 1e-9);
    assert.ok(sideways(hip, ankle, 0, extra / 2) < 0);
  });

  test("reads the lean across the foot's heading only", (): void => {
    const lean: IAutoMovieVector3 = { x: 0.6, y: 0.48, z: 0 };
    // Turned 90°, the foot's lateral axis lies along −z.
    const turned: IAutoMovieVector3 = { x: 0, y: 0.48, z: -0.6 };
    assert.ok(Math.abs(sideways(lean, ankle, 0, 5) - sideways(turned, ankle, 90, 5)) < 1e-9);
    // A lean along the heading asks no roll.
    assert.equal(sideways({ x: 0, y: 0.48, z: 0.6 }, ankle, 0, 0), 0);
  });
});
