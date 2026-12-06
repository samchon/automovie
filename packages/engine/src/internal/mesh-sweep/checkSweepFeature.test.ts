import type { IAutoMovieSweep } from "@automovie/interface";

import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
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
    for (const points of [
      [
        { at: 0, angle: 0, radius: 0.1 },
        { at: 1, angle: 1, radius: 0.2 },
      ],
      [
        { at: 0.2, angle: 0, offset: -0.01 },
        { at: 0.8, angle: 0, offset: 0 },
      ],
    ])
      assert.equal(refusal({ points, width: 0.05 }, 0), "admitted");
  });

  test("refuses a nonpositive width or fewer than two points", () => {
    const points: IAutoMovieSweep.IFeaturePoint[] = [
      { at: 0, angle: 0, radius: 0.1 },
      { at: 1, angle: 0, radius: 0.1 },
    ];
    assert.equal(
      refusal({ points, width: 0 }, 2),
      "sweep feature 2 width must be positive",
    );
    assert.equal(
      refusal({ points: points.slice(0, 1), width: 1 }, 4),
      "sweep feature 4 needs at least two points",
    );
  });

  test("refuses a point off the domain", () => {
    for (const at of [-0.01, 1.01])
      assert.equal(
        refusal(
          {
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

  test("refuses mixed, doubled or missing value modes", () => {
    const message: string =
      "sweep feature 3 must give every point either a radius or an offset";
    for (const second of [
      { at: 1, angle: 0, offset: 0.1 },
      { at: 1, angle: 0, radius: 0.1, offset: 0.1 },
      { at: 1, angle: 0 },
    ])
      assert.equal(
        refusal(
          { points: [{ at: 0, angle: 0, radius: 0.1 }, second], width: 1 },
          3,
        ),
        message,
      );
    assert.equal(
      refusal(
        {
          points: [
            { at: 0, angle: 0, offset: 0.1 },
            { at: 1, angle: 0, radius: 0.1 },
          ],
          width: 1,
        },
        3,
      ),
      message,
    );
  });

  test("refuses a nonpositive radius", () => {
    assert.equal(
      refusal(
        {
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
