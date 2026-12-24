import assert from "node:assert/strict";
import { describe, test } from "vitest";
import type { IAutoMovieSweep } from "@automovie/interface";

import { checkSweepFeature } from "./checkSweepFeature";

function refusal(feature: IAutoMovieSweep.IFeature, index: number): string {
  try {
    checkSweepFeature(feature, index);
  } catch (error) {
    return (error as Error).message;
  }
  return "admitted";
}

describe("checkSweepFeature", () => {
  test("admits radius features and offset features", () => {
    for (const feature of [
      {
        type: "radius",
        points: [
          { at: 0, angle: 0, radius: 0.1 },
          { at: 1, angle: 1, radius: 0.2 },
        ],
        width: 0.05,
      },
      {
        type: "offset",
        points: [
          { at: 0.2, angle: 0, offset: -0.01 },
          { at: 0.8, angle: 0, offset: 0 },
        ],
        width: 0.05,
      },
    ] satisfies IAutoMovieSweep.IFeature[])
      assert.equal(refusal(feature, 0), "admitted");
  });

  test("refuses a nonpositive width or fewer than two points", () => {
    const points: IAutoMovieSweep.IRadiusPoint[] = [
      { at: 0, angle: 0, radius: 0.1 },
      { at: 1, angle: 0, radius: 0.1 },
    ];
    assert.equal(
      refusal({ type: "radius", points, width: 0 }, 2),
      "sweep feature 2 width must be positive",
    );
    assert.equal(
      refusal({ type: "radius", points: points.slice(0, 1), width: 1 }, 4),
      "sweep feature 4 needs at least two points",
    );
  });

  test("refuses a point off the domain", () => {
    for (const at of [-0.01, 1.01])
      assert.equal(
        refusal(
          {
            type: "radius",
            points: [
              { at: 0.5, angle: 0, radius: 0.1 },
              { at, angle: 0, radius: 0.1 },
            ],
            width: 1,
          },
          1,
        ),
        "sweep feature 1 point lies off the surface's domain",
      );
  });

  test("refuses a nonpositive radius", () => {
    assert.equal(
      refusal(
        {
          type: "radius",
          points: [
            { at: 0, angle: 0, radius: 0.1 },
            { at: 1, angle: 0, radius: 0 },
          ],
          width: 1,
        },
        0,
      ),
      "sweep feature 0 radius must be positive",
    );
  });
});
