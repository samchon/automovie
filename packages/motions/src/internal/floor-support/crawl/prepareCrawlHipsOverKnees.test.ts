import type { AutoMovieHumanSide, IAutoMovieVector3 } from "@automovie/interface";

import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareCrawlHipsOverKnees } from "./prepareCrawlHipsOverKnees";

describe("prepareCrawlHipsOverKnees", () => {
  const over = prepareCrawlHipsOverKnees(0.5, { x: 0, y: 0, z: 1 }, { left: 0, right: 0 }, 0.2);
  function knees(left: number, right: number, along: number = 0.3): Record<AutoMovieHumanSide, IAutoMovieVector3> {
    return { left: { x: 0.1, y: left, z: along }, right: { x: -0.1, y: right, z: along } };
  }
  const level: IAutoMovieVector3 = { x: 0.2, y: 0.6, z: 0 };

  test("stands the hips a thigh from each knee: a 0.3 m lead under a 0.5 m thigh rises 0.4 m", () => {
    const result = over(level, knees(0.05, 0.05), 90);
    assert.ok(Math.abs(result.point.y - 0.45) <= 1e-12);
    assert.equal(result.point.x, 0.2);
    assert.equal(result.point.z, 0);
    assert.equal(result.hike, 0);
  });

  test("hikes the pelvis toward the higher hip by the angle whose sine is the drop over the hips' reach", () => {
    const result = over(level, knees(0.05, 0.15), 90);
    assert.ok(Math.abs(result.point.y - 0.5) <= 1e-12);
    assert.ok(Math.abs(result.hike - -30) <= 1e-9);
  });

  test("shortens the hips' reach by the trunk's pitch, and refuses a hike when the trunk is upright", () => {
    assert.ok(Math.abs(over(level, knees(0.05, 0.1), 30).hike - -30) <= 1e-9);
    assert.equal(over(level, knees(0.05, 0.15), 0).hike, 0);
  });

  test("clamps a knee beyond a thigh's lead to the knee's own height and a drop beyond the reach to a right angle", () => {
    const result = over(level, knees(0.05, 0.55, 0.7), 90);
    assert.ok(Math.abs(result.point.y - 0.3) <= 1e-12);
    assert.ok(Math.abs(result.hike - -90) <= 1e-12);
  });
});
