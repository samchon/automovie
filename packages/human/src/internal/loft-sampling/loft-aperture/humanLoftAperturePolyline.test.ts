import type { AutoMovieVector3Tuple } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanLoftAperturePolyline } from "./humanLoftAperturePolyline";

describe("humanLoftAperturePolyline", () => {
  test("samples the closed outline at 720 even angles from 0, without repeating the start", () => {
    // x = 2 cos t, y = 2 sin t, z = 0.
    const points: AutoMovieVector3Tuple[] = humanLoftAperturePolyline({
      name: "circle",
      order: 1,
      coefficients: [0, 2, 0, 0, 0, 2, 0, 0, 0],
      forward: [0, 0, 1],
      depth: 1,
    });
    assert.equal(points.length, 720);
    assert.deepEqual(points[0], [2, 0, 0]);
    const quarter: AutoMovieVector3Tuple = points[180]!;
    assert.ok(Math.abs(quarter[0]) < 1e-15 && Math.abs(quarter[1] - 2) < 1e-15);
    for (const p of points) assert.ok(Math.abs(Math.hypot(p[0], p[1]) - 2) < 1e-15);
  });
});
