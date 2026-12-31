import type { AutoMovieCubicBezierControls3, IAutoMovieCubicBezierCurve64 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { controls } from "./controls";
import { tessellateContour64 } from "./tessellateContour64";

/** A closed cubic contour with the given phase width of each span. */
function contour(
  spans: AutoMovieCubicBezierControls3[],
  phaseIntervals: number[],
): IAutoMovieCubicBezierCurve64 {
  return { type: "cubicBezier", name: "contour", closed: true, unit: "mm", phaseUnit: "turn", phaseIntervals, spans };
}

/** A straight span with controls at thirds. */
function line(from: readonly [number, number], to: readonly [number, number]): AutoMovieCubicBezierControls3 {
  const at = (third: number): [number, number, number] => [
    from[0] + ((to[0] - from[0]) / 3) * third,
    from[1] + ((to[1] - from[1]) / 3) * third,
    0,
  ];
  return [at(0), at(1), at(2), at(3)];
}

/** A square of 3 mm. */
const square: AutoMovieCubicBezierControls3[] = [
  line([0, 0], [3, 0]),
  line([3, 0], [3, 3]),
  line([3, 3], [0, 3]),
  line([0, 3], [0, 0]),
];

describe("tessellateContour64", () => {
  test("restores the area of one closed span and rebuilds each compact net bit for bit", () => {
    const loop: AutoMovieCubicBezierControls3 = [[0, 0, 0], [4, 0, 0], [0, 4, 0], [0, 0, 0]];
    const source = contour([loop], [1]);
    const { knots, area } = tessellateContour64(source, 10, 3);
    assert.equal(area, true);
    // The loop is (12t(1-t)², 12t²(1-t)). Its midpoint and first quarter span the plane.
    assert.deepEqual(knots.map(({ p, phase }) => [phase, p]), [
      [0, [0, 0, 0]], [0.25, [27 / 16, 9 / 16, 0]], [0.5, [1.5, 1.5, 0]],
    ]);
    assert.throws(() => tessellateContour64(source, 10, 2), /leaf subdivision budget/);
    for (const { leaf } of tessellateContour64(source, 0.01).knots) {
      const { net, ...compact } = leaf!;
      assert.deepEqual(controls(Object.freeze(compact)), net);
    }
  });

  test("drops a half that rounds to one place during area restoration", () => {
    // Halfway between 1 and its successor rounds to 1. The first half of the
    // first span collapses, then the return span supplies the off-line knot.
    const next: number = 1 + Number.EPSILON;
    const source = contour([
      [[1, 1, 0], [1, 1, 0], [1, next, 0], [next, 1, 0]],
      [[next, 1, 0], [next, 2, 0], [1, 2, 0], [1, 1, 0]],
    ], [1, 1]);
    const { knots, area } = tessellateContour64(source, 2);
    assert.equal(area, true);
    assert.deepEqual(knots.map(({ p, phase }) => [phase, p]), [
      [0.5, [1, 1, 0]], [1, [next, 1, 0]], [1.5, [1, 1.75, 0]],
    ]);
  });

  test("counts the phase of a last span that stays in one place", () => {
    const moving = tessellateContour64(contour(square, [0.25, 1.5, 0.75, 2]), 0.1);
    assert.deepEqual(
      moving.knots.map(({ phase }) => phase),
      [0, 0.25, 1.75, 2.5],
    );
    assert.equal(moving.period, 4.5);
    const resting = tessellateContour64(
      contour([...square, line([0, 0], [0, 0])], [0.25, 1.5, 0.75, 2, 0.5]),
      0.1,
    );
    // The resting span has no knot, so the knots alone would end the phase at 4.5.
    assert.deepEqual(resting.knots, moving.knots);
    assert.equal(resting.knots.at(-1)!.leaf!.end, 4.5);
    assert.equal(resting.period, 5);
  });

  test("tells whether the knots span a plane", () => {
    assert.equal(tessellateContour64(contour(square, [1, 1, 1, 1]), 0.1).area, true);
    // Both spans are flat enough at first and meet on one line. A split leaves it.
    const lens: AutoMovieCubicBezierControls3[] = [
      [[0, 0, 0], [1, 1, 0], [2, 1, 0], [3, 0, 0]],
      [[3, 0, 0], [2, -1, 0], [1, -1, 0], [0, 0, 0]],
    ];
    assert.equal(tessellateContour64(contour(lens, [1, 1]), 10).area, true);
    // A line walked both ways and a single place have no plane.
    const back = tessellateContour64(contour([line([0, 0], [3, 0]), line([3, 0], [0, 0])], [1, 1]), 0.1);
    assert.deepEqual([back.area, back.knots.length, back.period], [false, 2, 2]);
    const place = tessellateContour64(contour([line([1, 1], [1, 1])], [1]), 0.1);
    assert.deepEqual([place.area, place.knots.length, place.period], [false, 1, 1]);
  });
});
