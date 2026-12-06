import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { evaluateTensionSegment } from "./evaluateTensionSegment";

describe("evaluateTensionSegment", () => {
  const xs: number[] = [0, 2, 3];
  const ys: number[] = [1, 5, 2];

  test("interpolates linearly without curvature at any tension", () => {
    for (const tension of [0, 1, 20]) {
      const value: number = evaluateTensionSegment(
        xs,
        ys,
        [0, 0, 0],
        3,
        0,
        tension,
        0,
        0.25,
      );
      assert.ok(Math.abs(value - 2) <= 1e-15);
    }
  });

  test("adds the parabola of a constant second derivative as a cubic", () => {
    // s'' = M over width h dips the chord by M h^2 / 8 at the middle.
    const value: number = evaluateTensionSegment(
      xs,
      ys,
      [4, 4, 0],
      3,
      0,
      0,
      0,
      0.5,
    );
    assert.ok(Math.abs(value - (3 - (4 * 2 * 2) / 8)) <= 1e-15);
  });

  test("hits the segment's knot values at both ends under tension", () => {
    const m: number[] = [3, -2, 0];
    assert.ok(
      Math.abs(evaluateTensionSegment(xs, ys, m, 3, 0, 2, 0, 0) - 1) <= 1e-14,
    );
    assert.ok(
      Math.abs(evaluateTensionSegment(xs, ys, m, 3, 0, 2, 0, 1) - 5) <= 1e-14,
    );
  });

  test("meets the cubic as the tension falls toward the threshold", () => {
    const m: number[] = [3, -2, 0];
    const cubic: number = evaluateTensionSegment(xs, ys, m, 3, 0, 0, 0, 0.3);
    const tense: number = evaluateTensionSegment(xs, ys, m, 3, 0, 1e-3, 0, 0.3);
    assert.ok(Math.abs(tense - cubic) <= 1e-6);
  });

  test("reads the wrap segment of a periodic profile", () => {
    // Period 4: the wrap segment runs from x = 3, y = 2 to x = 4, y = 1.
    const value: number = evaluateTensionSegment(
      xs,
      ys,
      [0, 0, 0],
      3,
      4,
      0,
      2,
      0.5,
    );
    assert.equal(value, 1.5);
  });
});
