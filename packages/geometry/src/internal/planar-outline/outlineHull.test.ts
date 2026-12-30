import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieVector2 } from "@automovie/interface";

import { outlineHull } from "./outlineHull";

const SQUARE: IAutoMovieVector2[] = [
  { x: 0, y: 0 }, { x: 2, y: 0 }, { x: 2, y: 2 }, { x: 0, y: 2 },
];

void test("returns the outline itself when no edge bulges", (): void => {
  assert.deepEqual(outlineHull({ outline: SQUARE }), SQUARE);
  assert.deepEqual(outlineHull({ outline: SQUARE, bulges: [0, 0, 0, 0] }), SQUARE);
});

void test("pushes an outward bulge's chord out by its sagitta", (): void => {
  // The counter-clockwise square's bottom edge with bulge -1 is a half circle
  // below the edge: sagitta = chord / 2 = 1, to the right of +x, so y - 1.
  const hull: IAutoMovieVector2[] = outlineHull({
    outline: SQUARE,
    bulges: [-1, 0, 0, 0],
  });
  assert.deepEqual(hull.slice(0, 3), [
    { x: 0, y: 0 }, { x: 0, y: -1 }, { x: 2, y: -1 },
  ]);
  assert.equal(hull.length, 6);
});

void test("adds nothing for an inward bulge, which stays inside the chord hull", (): void => {
  assert.deepEqual(outlineHull({ outline: SQUARE, bulges: [0.5, 0, 0, 0] }), SQUARE);
});

void test("keeps representable 1e308 circle arcs finite, refuses overflowing outward arc corners, and preserves edit/undo parity", (): void => {
  const big: number = 1e308;
  const circle = outlineHull({
    outline: [{ x: -big, y: 0 }, { x: big, y: 0 }],
    bulges: [1, 1],
  });
  assert.equal(circle.length, 6);
  for (const p of circle)
    assert.ok(Number.isFinite(p.x) && Number.isFinite(p.y));

  // Pushing an outward half-circle past Number.MAX_VALUE refuses with RangeError rather than emitting Infinity.
  const limit: number = Number.MAX_VALUE * 0.75;
  assert.throws(
    () =>
      outlineHull({
        outline: [
          { x: -limit, y: -limit },
          { x: limit, y: -limit },
          { x: limit, y: limit },
          { x: -limit, y: limit },
        ],
        bulges: [-1, 0, 0, 0],
      }),
    RangeError,
  );

  // Edit -> undo parity.
  const a = outlineHull({ outline: SQUARE, bulges: [-0.5, 0, 0, 0] });
  const edited = outlineHull({ outline: SQUARE, bulges: [-1, 0, 0, 0] });
  assert.notDeepEqual(edited, a);
  assert.deepEqual(outlineHull({ outline: SQUARE, bulges: [-0.5, 0, 0, 0] }), a);
});
