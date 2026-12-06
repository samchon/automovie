import { assert, describe, test } from "../../../../../test/src/support/unit";
import { capsule } from "./capsule";

describe("capsule", (): void => {
  test("computes the open parameter interval where a plan ray stays within radius of a segment", (): void => {
    // Ray along +X at z = 0: from = (0, 0, 0), direction = (1, 0, 0).
    // Segment along X from (2, 0, 0) to (5, 0, 0) with radius 1 enters at t = 1 and exits at t = 6!
    const collinear = capsule(
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 2, y: 0, z: 0 },
      { x: 5, y: 0, z: 0 },
      1,
    )!;
    assert.ok(collinear !== null);
    assert.ok(Math.abs(collinear.start - 1) <= 1e-12);
    assert.ok(Math.abs(collinear.end - 6) <= 1e-12);

    // Perpendicular crossing across segment (3, 0, -2) -> (3, 0, 2) with radius 0.5 enters at t = 2.5 and exits at t = 3.5!
    const crossing = capsule(
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 3, y: 0, z: -2 },
      { x: 3, y: 0, z: 2 },
      0.5,
    )!;
    assert.ok(crossing !== null);
    assert.ok(Math.abs(crossing.start - 2.5) <= 1e-12);
    assert.ok(Math.abs(crossing.end - 3.5) <= 1e-12);

    // Parallel ray 2 m offset from segment with radius 1 never enters the capsule.
    assert.equal(
      capsule(
        { x: 0, y: 0, z: 2 },
        { x: 1, y: 0, z: 0 },
        { x: 0, y: 0, z: 0 },
        { x: 4, y: 0, z: 0 },
        1,
      ),
      null,
    );
  });
});
