import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import type { ISweepMeshRing } from "./ISweepMeshRing";
import { ringGap } from "./ringGap";

describe("ringGap", () => {
  test("measures the in-plane distance between two ring points", () => {
    const ring: ISweepMeshRing = {
      frame: {
        origin: { x: 0, y: 0, z: 0 },
        x: { x: 1, y: 0, z: 0 },
        y: { x: 0, y: 1, z: 0 },
        normal: { x: 0, y: 0, z: 1 },
      },
      along: 0,
      winding: [1],
      plan: {
        points: [
          { x: 0, y: 0 },
          { x: 3, y: 4 },
          { x: -3, y: 4 },
        ],
        sourceIndices: [0, 1, 2],
        rings: [{ start: 0, count: 3 }],
        area: 12,
      },
      // World points are ignored: the gap is read in the section plane.
      points: [
        { x: 0, y: 0, z: 100 },
        { x: 0, y: 0, z: 200 },
        { x: 0, y: 0, z: 300 },
      ],
    };
    assert.equal(ringGap(ring, 0, 1), 5);
    assert.equal(ringGap(ring, 1, 2), 6);
  });
});
