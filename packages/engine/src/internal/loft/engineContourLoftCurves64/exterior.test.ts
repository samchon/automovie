import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { exterior } from "./exterior";

describe("exterior", () => {
  test("rotates the list to start at the point farthest from the arc-length centroid", () => {
    // The wire centroid of this 3 × 1 mm right triangle is near (1.29, 0.29):
    // (3, 0) lies 1.73 mm from it, (0, 1) 1.47 mm and the origin 1.32 mm.
    assert.deepEqual(
      exterior([
        [0, 1, 0],
        [0, 0, 0],
        [3, 0, 0],
      ]),
      [
        [3, 0, 0],
        [0, 1, 0],
        [0, 0, 0],
      ],
    );
  });

  test("keeps the order when the first point is already the farthest", () => {
    const points: [number, number, number][] = [
      [3, 0, 0],
      [0, 1, 0],
      [0, 0, 0],
    ];
    assert.deepEqual(exterior(points), points);
  });
});
