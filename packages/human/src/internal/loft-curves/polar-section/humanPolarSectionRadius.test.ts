import { assert, describe, test } from "../../../../../../test/src/support/unit";
import { humanPolarSectionRadius } from "./humanPolarSectionRadius";

describe("humanPolarSectionRadius", () => {
  const square: [number, number][] = [
    [-1, -1],
    [1, -1],
    [1, 1],
    [-1, 1],
  ];

  test("reads the distance along a ray from the origin to the outline", () => {
    assert.ok(Math.abs(humanPolarSectionRadius(square, [0, 0], 0) - 1) < 1e-15);
    assert.ok(Math.abs(humanPolarSectionRadius(square, [0, 0], Math.PI / 4) - Math.SQRT2) < 1e-15);
    assert.ok(Math.abs(humanPolarSectionRadius(square, [0.5, 0], Math.PI) - 1.5) < 1e-15);
  });

  test("keeps the farthest crossing and reads 0 when the ray misses", () => {
    // A notch: the ray along +x at height 0.75 leaves at x = 1, re-enters at x = 2 and leaves again at x = 3.
    const notched: [number, number][] = [
      [-1, -1],
      [3, -1],
      [3, 1],
      [2, 1],
      [2, 0.5],
      [1, 0.5],
      [1, 1],
      [-1, 1],
    ];
    assert.ok(Math.abs(humanPolarSectionRadius(notched, [0, 0.75], 0) - 3) < 1e-15);
    assert.equal(humanPolarSectionRadius(square, [5, 5], 0), 0);
  });
});
