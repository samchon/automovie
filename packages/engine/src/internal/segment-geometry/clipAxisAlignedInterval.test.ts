import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { clipAxisAlignedInterval } from "./clipAxisAlignedInterval";

const BOX = { min: { x: 0, y: 0, z: 0 }, max: { x: 1, y: 1, z: 1 } };
const SEGMENT = { vector: "endpoint", limit: 1, parallelTolerance: 0, parallelEquality: false, acceptsTouch: true } as const;
const AXES = ["x", "y", "z"] as const;

describe("clipAxisAlignedInterval", () => {
  test("enters and exits a unit box at the slab crossings", () => {
    // From x = -1 to x = 3 at y = z = 0.5: inside for x in [0, 1].
    assert.deepEqual(
      clipAxisAlignedInterval(AXES, { x: -1, y: 0.5, z: 0.5 }, { x: 3, y: 0.5, z: 0.5 }, BOX, SEGMENT),
      [0.25, 0.5],
    );
  });

  test("caps the exit at the limit and starts at zero inside", () => {
    // A ray from the centre along +x leaves at x = 1 after 0.5; the reach 0.2 stops first.
    const ray = { ...SEGMENT, vector: "direction", limit: 0.2 } as const;
    assert.deepEqual(clipAxisAlignedInterval(AXES, { x: 0.5, y: 0.5, z: 0.5 }, { x: 1, y: 0, z: 0 }, BOX, ray), [0, 0.2]);
  });

  test("admits a parallel axis only when its start lies in the slab", () => {
    const parallel = { ...SEGMENT, parallelTolerance: 1e-12 } as const;
    const inside = clipAxisAlignedInterval(AXES, { x: -1, y: 0.5, z: 0.5 }, { x: 2, y: 0.5, z: 0.5 }, BOX, parallel);
    const above = clipAxisAlignedInterval(AXES, { x: -1, y: 1.5, z: 0.5 }, { x: 2, y: 1.5, z: 0.5 }, BOX, parallel);
    assert.deepEqual([inside, above], [[1 / 3, 2 / 3], null]);
  });

  test("counts a step equal to the tolerance as parallel only by policy", () => {
    const tolerance = { ...SEGMENT, vector: "direction", limit: 10, parallelTolerance: 0.5 } as const;
    // A y step of exactly 0.5 from y = 2 never reaches the box when parallel.
    const start = { x: 0.5, y: 2, z: 0.5 };
    const step = { x: 0, y: -0.5, z: 0 };
    assert.equal(clipAxisAlignedInterval(AXES, start, step, BOX, { ...tolerance, parallelEquality: true }), null);
    assert.deepEqual(clipAxisAlignedInterval(AXES, start, step, BOX, tolerance), [2, 4]);
  });

  test("refuses a corner touch unless touching is accepted", () => {
    // The segment passes through the corner (1, 1) of the XZ plan only.
    const start = { x: 0, y: 0, z: 2 };
    const end = { x: 2, y: 0, z: 0 };
    assert.deepEqual(clipAxisAlignedInterval(["x", "z"], start, end, BOX, SEGMENT), [0.5, 0.5]);
    assert.equal(clipAxisAlignedInterval(["x", "z"], start, end, BOX, { ...SEGMENT, acceptsTouch: false }), null);
  });

  test("widens every clipped face by the padding and clips only the listed axes", () => {
    // y is far outside the box, but only x is clipped; padding 1 moves the
    // x faces to -1 and 2.
    const start = { x: -3, y: 9, z: 9 };
    const end = { x: 5, y: 9, z: 9 };
    assert.deepEqual(
      clipAxisAlignedInterval(["x"], start, end, BOX, { ...SEGMENT, padding: 1 }),
      [0.25, 0.625],
    );
  });
});
