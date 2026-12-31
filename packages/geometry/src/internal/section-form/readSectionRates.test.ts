import type { IAutoMovieVector3 } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { AutoMovieGeometryViewAxis } from "../../geometry/surface/AutoMovieGeometryViewAxis";
import { requireGeometryValue } from "../test/engine/geometry/requireGeometryValue";
import { readSectionRates } from "./readSectionRates";

function near(value: IAutoMovieVector3, expected: readonly [number, number, number]): void {
  for (const [i, axis] of (["x", "y", "z"] as const).entries())
    assert.ok(Math.abs(value[axis] - expected[i]!) <= 1e-9, `${axis}: ${value[axis]} instead of ${expected[i]}`);
}

describe("readSectionRates", () => {
  test("tells for each metre how far the plane moves and how fast its axes turn", () => {
    // The natural cubic through (0, 0), (0, h) and (h, h) at equal steps h passes its middle knot
    // with the velocity (1/2, 1/2) and the acceleration (3/2, -3/2) / h. Its unit tangent t then
    // turns by 3/h for each metre. The first axis stands across the plane of the curve and
    // stays. The second one is (-1, 1) / sqrt(2) and turns towards t at that rate.
    for (const h of [0.2, 2]) {
      const axis = requireGeometryValue(AutoMovieGeometryViewAxis.minimal(
        [
          { station: 0, point: [0, 0, 0] },
          { station: 1000 * h, point: [0, 1000 * h, 0] },
          { station: 2000 * h, point: [1000 * h, 1000 * h, 0] },
        ],
        [0, 0, 1],
        100 * h,
      ));
      const rates = readSectionRates(axis, h, "last");
      assert.ok(rates !== null);
      assert.equal(rates.station, 1);
      near(rates.frame.origin, [0, h, 0]);
      near(rates.origin, [0.5, 0.5, 0]);
      near(rates.x, [0, 0, 0]);
      near(rates.y, [(3 * Math.SQRT1_2) / h, (3 * Math.SQRT1_2) / h, 0]);
    }
  });

  test("has no rate where the origin leaves a pole within the section plane", () => {
    // The origin follows x = 2 sqrt(s) millimetres on level planes. At the pole it moves along the
    // plane at infinite speed, and above it by 1 / sqrt(s) for each unit of height.
    const axis = requireGeometryValue(AutoMovieGeometryViewAxis.level(
      {
        knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: 100, value: 20 }],
        parameter: { type: "root", pole: 0, end: "bottom" },
      },
      { knots: [{ site: "foot", station: 0, value: 0 }, { site: "head", station: 100, value: 0 }] },
    ));
    assert.equal(readSectionRates(axis, 0, "first"), null);
    const above = readSectionRates(axis, 0.1, "last");
    assert.ok(above !== null);
    assert.equal(above.station, 1);
    near(above.origin, [0.1, 1, 0]);
  });
});
