import {
  AutoMovieEngineMotionGroundFit,
  AutoMovieEngineQuaternion,
} from "@automovie/engine";
import type { IAutoMovieTransform } from "@automovie/interface";
import { TestValidator } from "@nestia/e2e";
import assert from "node:assert/strict";

import { nclose } from "../../../../tooling/test-runner/src/support/numeric/nclose";
import { vclose } from "../../../../tooling/test-runner/src/support/numeric/vclose";

/**
 * Keep the support midpoint when local coordinates and live scale have opposite magnitudes.
 *
 * Scenarios:
 *
 * 1. Two positive then two negative extreme X coordinates form a rectangle on a side slope.
 * 2. Three equal maximum local heights become an ordinary world height.
 * 3. One subnormal local height contributes to the mean after scaling it up.
 *
 * @evidence contracts/development/common.md#meaningful-documentation Names overflow, the maximum mean and subnormal contributions.
 * @evidence contracts/development/testing.md#behavioral-verification Reads prepared fits at reciprocal local and live scales.
 * @evidence contracts/development/testing.md#independent-expectations Symmetry fixes the plan midpoint, the side slope gives a 3-4-5 triangle, and flat ground gives the negated mean height and signed offsets.
 */
export function test_engine_motion_ground_fit_extreme_scale(): void {
  const relative: number = 1e-12;
  const level: IAutoMovieTransform = {
    translation: { x: 0, y: 7, z: 0 },
    rotation: AutoMovieEngineQuaternion.identity(),
    scale: { x: 1, y: 1, z: 1 },
  };
  const rectangle = AutoMovieEngineMotionGroundFit.prepareFit({
    contacts: [
      { x: 1e308, y: -0.5, z: -1 },
      { x: 1e308, y: -0.5, z: 1 },
      { x: -1e308, y: -0.5, z: -1 },
      { x: -1e308, y: -0.5, z: 1 },
    ],
    ground: { height: (x: number): number => 0.75 * x },
  });
  for (const xScale of [1e-308, 2e-308]) {
    const fit = rectangle({ ...level, scale: { x: xScale, y: 3, z: 1 } });
    assert(fit.success);
    const result = fit.value;
    const halfWidth: number = 1e308 * xScale;
    // The scaled midpoint is (0, -1.5, 0). Its tilt gives (0.9, -1.2, 0).
    TestValidator.predicate(
      `an extreme rectangle fits the side slope at half-width ${halfWidth}`,
      nclose(result.plane.slope.x, 0.75, 0.75 * relative) &&
        vclose(result.plane.point, { x: 0, y: 0, z: 0 }, halfWidth * relative) &&
        vclose(
          result.placement.translation,
          { x: -0.9, y: 1.2, z: 0 },
          1.5 * relative,
        ) &&
        result.residuals.every((r: number): boolean =>
          nclose(r, 0, halfWidth * relative),
        ),
    );
  }

  const maximum: number = Number.MAX_VALUE;
  const reducedHeight: number = maximum * 1e-308;
  const highFit = AutoMovieEngineMotionGroundFit.prepareFit({
    contacts: [
      { x: -1, y: maximum, z: -1 },
      { x: 1, y: maximum, z: -1 },
      { x: 0, y: maximum, z: 2 },
    ],
  })({ ...level, scale: { x: 1, y: 1e-308, z: 1 } });
  assert(highFit.success);
  const high = highFit.value;
  TestValidator.predicate(
    "three maximum local heights have the same scaled mean height",
    nclose(
      high.placement.translation.y,
      -reducedHeight,
      reducedHeight * relative,
    ) &&
      high.residuals.every((r: number): boolean =>
        nclose(r, 0, reducedHeight * relative),
      ),
  );

  const tinyFit = AutoMovieEngineMotionGroundFit.prepareFit({
    contacts: [
      { x: -1, y: -Number.MIN_VALUE, z: -1 },
      { x: 1, y: 0, z: -1 },
      { x: -1, y: 0, z: 1 },
      { x: 1, y: 0, z: 1 },
    ],
  })({ ...level, scale: { x: 1, y: 1e308, z: 1 } });
  assert(tinyFit.success);
  const tiny = tinyFit.value;
  const rise: number = (Number.MIN_VALUE * 1e308) / 4;
  TestValidator.predicate(
    "an enlarged subnormal support contributes to the midpoint height",
    nclose(tiny.placement.translation.y, rise, rise * relative) &&
      [3, -1, -1, -1].every((offset: number, i: number): boolean =>
        nclose(tiny.residuals[i]!, offset * rise, rise * relative),
      ),
  );
}
