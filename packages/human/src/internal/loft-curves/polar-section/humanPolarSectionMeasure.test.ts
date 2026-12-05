import type { IAutoMovieHumanPolarSection } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanPolarSectionMeasure } from "./humanPolarSectionMeasure";

describe("humanPolarSectionMeasure", () => {
  test("reads the area centroid and the radius of the circle of equal area, in either winding", () => {
    const square: [number, number][] = [
      [1, 2],
      [3, 2],
      [3, 4],
      [1, 4],
    ];
    for (const polygon of [square, [...square].reverse()]) {
      const { centre, radius }: IAutoMovieHumanPolarSection.ISection = humanPolarSectionMeasure(polygon);
      assert.ok(Math.abs(centre[0] - 2) < 1e-15 && Math.abs(centre[1] - 3) < 1e-15);
      assert.ok(Math.abs(radius - Math.sqrt(4 / Math.PI)) < 1e-15);
    }
  });

  test("weights the centroid by area, not by vertices", () => {
    // An L of three unit squares: area 3, centroid (5/6, 5/6).
    const { centre }: IAutoMovieHumanPolarSection.ISection = humanPolarSectionMeasure([
      [0, 0],
      [2, 0],
      [2, 1],
      [1, 1],
      [1, 2],
      [0, 2],
    ]);
    assert.ok(Math.abs(centre[0] - 5 / 6) < 1e-15 && Math.abs(centre[1] - 5 / 6) < 1e-15);
  });
});
