import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieEngineNaturalSpline } from "./AutoMovieEngineNaturalSpline";

test("an even three-knot spline has a stationary median and mirrored jets", () => {
  const spline = AutoMovieEngineNaturalSpline.create([-1, 0, 1], [1, 0, 1]);
  // The half-cubic 1.5x² − 0.5x³ has zero median slope and zero end curvature.
  assert.deepEqual(AutoMovieEngineNaturalSpline.read(spline, 0), [0, 0, 3]);
  assert.deepEqual(AutoMovieEngineNaturalSpline.read(spline, 0.5), [
    0.3125, 1.125, 1.5,
  ]);
  assert.deepEqual(AutoMovieEngineNaturalSpline.read(spline, -0.5), [
    0.3125, -1.125, 1.5,
  ]);
});
