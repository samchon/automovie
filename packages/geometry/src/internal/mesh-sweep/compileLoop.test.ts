import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type {
  IAutoMovieSweepSection,
  IAutoMovieSweepSectionPolygon,
} from "@automovie/interface";

import type { ICompiledLoop } from "./ICompiledLoop";
import { compileLoop } from "./compileLoop";

/** A centred square of half-width `h`, counter-clockwise from (h, -h). */
function square(h: number): IAutoMovieSweepSectionPolygon {
  return {
    type: "polygon",
    points: [
      { x: h, y: -h },
      { x: h, y: h },
      { x: -h, y: h },
      { x: -h, y: -h },
    ],
  };
}

function near(
  actual: IAutoMovieSweepSection.IPoint,
  x: number,
  y: number,
  what: string,
): void {
  assert.ok(
    Math.abs(actual.x - x) <= 1e-12 && Math.abs(actual.y - y) <= 1e-12,
    `${what}: ${actual.x}, ${actual.y}`,
  );
}

describe("compileLoop", () => {
  test("places polygon corners at equal loop shares and carries them along the spine", () => {
    // Between two stations each corner runs straight: half-width 1 to 3.
    const loop: ICompiledLoop = compileLoop([square(1), square(3)], [0, 1], 0);
    near(loop.point(0, 0), 1, -1, "start corner");
    near(loop.point(1, 0.25), 3, 3, "end second corner");
    near(loop.point(0.5, 0.5), -2, 2, "middle third corner");
  });

  test("runs straight between corners and wraps the loop coordinate", () => {
    const loop: ICompiledLoop = compileLoop([square(1), square(1)], [0, 1], 0);
    near(loop.point(0.5, 0.125), 1, 0, "first edge midpoint");
    near(loop.point(0.5, 0.875), 0, -1, "closing edge midpoint");
    near(loop.point(0.5, 1.125), 1, 0, "next turn");
    near(loop.point(0.5, -0.875), 1, 0, "previous turn");
  });

  test("reads a row as the loop reads the place", () => {
    const loop: ICompiledLoop = compileLoop([square(1), square(3)], [0, 1], 0);
    const row = loop.prepareRow(0.5);
    for (const v of [0, 0.125, 0.4, 0.875, 1.3, -0.2]) {
      const { x, y } = loop.point(0.5, v);
      assert.deepEqual(row.point(v), { x, y });
      assert.equal(row.radius(v), Math.hypot(x, y));
    }
  });

  test("refuses radial sections and stations unlike station 0", () => {
    assert.throws(
      () =>
        compileLoop(
          [square(1), { type: "radial", radii: [1, 1, 1] }],
          [0, 1],
          0,
        ),
      /^Error: radial sections need direction correspondence$/,
    );
    const triangle: IAutoMovieSweepSectionPolygon = {
      type: "polygon",
      points: [
        { x: 1, y: 0 },
        { x: 0, y: 1 },
        { x: -1, y: -1 },
      ],
    };
    assert.throws(
      () => compileLoop([square(1), triangle], [0, 1], 2),
      /^Error: sweep station 1 loop 2 must be a polygon of 4 corners like station 0, or a curve like it$/,
    );
    assert.throws(
      () =>
        compileLoop(
          [
            square(1),
            {
              type: "superellipse",
              right: 1,
              up: 1,
              left: 1,
              down: 1,
              exponents: {
                upperRight: 2,
                upperLeft: 2,
                lowerLeft: 2,
                lowerRight: 2,
              },
            },
          ],
          [0, 1],
          0,
        ),
      /^Error: sweep station 1 loop 0 must be a polygon of 4 corners like station 0, or a curve like it$/,
    );
  });
});
