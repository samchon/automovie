import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep } from "@automovie/interface";

import { prepareSweepFeature } from "./prepareSweepFeature";
import type {
  IAutoMovieCompileSweepFeatureOutput,
} from "../../geometry/sweep/IAutoMovieCompileSweepFeatureOutput";

const UNIT = { length: 1, radius: 1 };
const FLAT = (): number => 0;

function near(actual: number, expected: number, tolerance: number = 1e-12): void {
  assert.ok(Math.abs(actual - expected) <= tolerance, `${actual} != ${expected}`);
}

// The band falls off as (1 - x^2)^3 over its width; x = 0.5 keeps 27/64.
const HALF_WIDTH_SHARE: number = 27 / 64;

describe("prepareSweepFeature", (): void => {
  test("a single relative point is a round bump of its offset", (): void => {
    const feature: IAutoMovieSweep.IFeature = { type: "offset", points: [{ at: 0.5, angle: 0, offset: 0.01 }], width: 0.1 };
    const output: IAutoMovieCompileSweepFeatureOutput = prepareSweepFeature(feature, UNIT);
    near(output.displacement(0.5, 0, 1, 1, FLAT), 0.01);
    near(output.displacement(0.5, 2 * Math.PI, 1, 1, FLAT), 0.01);
    near(output.displacement(0.55, 0, 1, 1, FLAT), 0.01 * HALF_WIDTH_SHARE, 1e-15);
    // The angular offset is measured in metres through the local radius.
    near(output.displacement(0.5, 0.1, 0.5, 1, FLAT), 0.01 * HALF_WIDTH_SHARE, 1e-15);
    assert.equal(output.displacement(0.7, 0, 1, 1, FLAT), 0);
    assert.equal(output.displacement(0.5, 0.2, 1, 1, FLAT), 0);
    assert.deepEqual(output.point(0.3), { u: 0.5, v: 0 });
  });

  test("an absolute point displaces by its radius over the guided surface", (): void => {
    const feature: IAutoMovieSweep.IFeature = { type: "radius", points: [{ at: 0.5, angle: 1, radius: 0.2 }], width: 0.1 };
    const guided = (u: number, angle: number): number => 0.1 + u * angle * 0.1;
    near(prepareSweepFeature(feature, UNIT).displacement(0.5, 1, 1, 1, guided), 0.2 - 0.15);
    // A fixed guide is read once at the point and overrides the query's guide.
    const fixed = prepareSweepFeature(feature, UNIT, (): number => 0.12);
    near(fixed.displacement(0.5, 1, 1, 1, guided), 0.08);
  });

  test("two relative points sweep a straight band with interpolated offset", (): void => {
    const feature: IAutoMovieSweep.IFeature = {
      type: "offset",
      points: [
        { at: 0, angle: 0, offset: 0.01 },
        { at: 0, angle: 0, offset: 0.5 },
        { at: 1, angle: 0, offset: 0.03 },
      ],
      width: 0.1,
    };
    const output: IAutoMovieCompileSweepFeatureOutput = prepareSweepFeature(feature, UNIT);
    // The repeated first point is dropped, so the path runs (0, 0) to (1, 0).
    const middle = output.point(0.5);
    near(middle.u, 0.5);
    near(middle.v, 0);
    assert.deepEqual(output.point(2), output.point(1));
    near(output.point(1).u, 1);
    near(output.displacement(0.5, 0, 1, 1, FLAT), 0.02, 1e-9);
    near(output.displacement(0.5, 0.05, 1, 1, FLAT), 0.02 * HALF_WIDTH_SHARE, 1e-9);
    assert.equal(output.displacement(1.2, 0, 1, 1, FLAT), 0);
    assert.equal(output.displacement(-0.1, 0, 1, 1, FLAT), 0);
  });

  test("consecutive angles unwrap the shorter way round", (): void => {
    const feature: IAutoMovieSweep.IFeature = {
      type: "offset",
      points: [
        { at: 0, angle: 3, offset: 0.01 },
        { at: 1, angle: -3, offset: 0.01 },
      ],
      width: 0.1,
    };
    const output: IAutoMovieCompileSweepFeatureOutput = prepareSweepFeature(feature, UNIT);
    near(output.point(1).v * 2 * Math.PI, 2 * Math.PI - 3, 1e-12);
    near(output.point(0).v * 2 * Math.PI, 3, 1e-12);
  });
});
