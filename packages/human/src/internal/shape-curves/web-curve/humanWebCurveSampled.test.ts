import type { AutoMovieVector3Tuple, IAutoMovieHumanWebCurve } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanWebCurveSampled } from "./humanWebCurveSampled";

describe("humanWebCurveSampled", () => {
  const near = (p: AutoMovieVector3Tuple, q: AutoMovieVector3Tuple, tolerance: number): boolean =>
    p.every((x: number, k: number): boolean => Math.abs(x - q[k]!) <= tolerance);

  test("reads a straight column at the point of each depth along the direction", () => {
    const read: IAutoMovieHumanWebCurve.SampledResult = humanWebCurveSampled(
      (u: number): AutoMovieVector3Tuple => [1 + 10 * u, 2, 3 + 5 * u],
      [1, 0, 0],
    );
    for (const depth of [0.3, 2.5, 7.77, 9.99]) assert.ok(near(read(depth), [1 + depth, 2, 3 + depth / 2], 1e-9));
  });

  test("holds the start at and before depth zero and runs on along the end tangent past the end", () => {
    const read: IAutoMovieHumanWebCurve.SampledResult = humanWebCurveSampled(
      (u: number): AutoMovieVector3Tuple => [10 * u, 0, 5 * u],
      [1, 0, 0],
    );
    assert.deepEqual(read(0), [0, 0, 0]);
    assert.deepEqual(read(-4), [0, 0, 0]);
    // The end tangent (2, 0, 1) / sqrt 5 gains depth 2 / sqrt 5 a unit, so 2 more mm of depth go 2 mm along x.
    assert.ok(near(read(12), [12, 0, 6], 1e-12));
  });

  test("reaches a saddle column's first depths at their square root", () => {
    // Depth 4u^2 across a column that leaves along y: depth 1 stands at u = 1/2.
    const read: IAutoMovieHumanWebCurve.SampledResult = humanWebCurveSampled(
      (u: number): AutoMovieVector3Tuple => [4 * u * u, 2 * u, 0],
      [1, 0, 0],
    );
    assert.ok(near(read(1), [1, 1, 0], 1e-8));
    assert.ok(near(read(0.01), [0.01, 0.1, 0], 1e-8));
  });

  test("reads the first point that reaches a depth when the column falls back and rises again", () => {
    // Depth 4u up to 1 at u = 1/4, back down to 1/2 at u = 1/2, then 3 per unit up to 2.
    const depth = (u: number): number => (u <= 0.25 ? 4 * u : u <= 0.5 ? 1.5 - 2 * u : 0.5 + 3 * (u - 0.5));
    const read: IAutoMovieHumanWebCurve.SampledResult = humanWebCurveSampled(
      (u: number): AutoMovieVector3Tuple => [depth(u), u, 0],
      [1, 0, 0],
    );
    assert.ok(near(read(0.75), [0.75, 0.1875, 0], 1e-9));
    // Depth 1.2 is reached again only on the last rise.
    assert.ok(near(read(1.2), [1.2, 0.5 + 0.7 / 3, 0], 1e-9));
  });

  test("brackets each depth between a sample below it and one at or above it, so the regula falsi settles in a few reads", () => {
    // The running maximum's first sample at or above a depth is a raw sample at or above it, and the one before
    // lies below it, whether or not the column fell back before: no level ever needs a 40-step bisection.
    let reads: number = 0;
    const depth = (u: number): number => (u <= 0.3 ? Math.sin((u * Math.PI) / 0.6) : 1 - 0.5 * Math.sin(((u - 0.3) * Math.PI) / 0.4) + 3 * Math.max(0, u - 0.7));
    const read: IAutoMovieHumanWebCurve.SampledResult = humanWebCurveSampled((u: number): AutoMovieVector3Tuple => {
      ++reads;
      return [depth(u), u, 0];
    }, [1, 0, 0]);
    for (const goal of [0.2, 0.6, 0.97, 1.1, 1.4]) {
      reads = 0;
      const point: AutoMovieVector3Tuple = read(goal);
      assert.ok(Math.abs(point[0] - goal) <= 1e-9, `depth ${goal}`);
      assert.ok(reads <= 8, `depth ${goal} took ${reads} reads`);
    }
  });
});
