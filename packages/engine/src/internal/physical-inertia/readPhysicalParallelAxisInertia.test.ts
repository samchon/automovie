import { assert, describe, it } from "../../../../../tooling/test-runner/src/support/unit";
import { readPhysicalParallelAxisInertia } from "./readPhysicalParallelAxisInertia";

describe("readPhysicalParallelAxisInertia", () => {
  it("adds m (|d|² E - d dᵀ) for a centre offset from the point", () => {
    // d = (1, 2, 3), |d|² = 14, m = 2.
    assert.deepEqual(
      readPhysicalParallelAxisInertia(2, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0 }),
      [26, -4, -6, -4, 20, -12, -6, -12, 10],
    );
  });

  it("reads only the difference of centre and point", () => {
    assert.deepEqual(
      readPhysicalParallelAxisInertia(2, { x: 2, y: 3, z: 4 }, { x: 1, y: 1, z: 1 }),
      readPhysicalParallelAxisInertia(2, { x: 1, y: 2, z: 3 }, { x: 0, y: 0, z: 0 }),
    );
  });

  it("adds nothing about the centre itself", () => {
    const centre = { x: 0.5, y: -1.25, z: 3 };
    for (const entry of readPhysicalParallelAxisInertia(7, centre, centre)) assert.equal(entry, 0);
  });
});
