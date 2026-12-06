import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createSupportSectionQuery } from "./createSupportSectionQuery";

// Half-planes n . (x, z) <= h for +x, +z, -x and -z.
const SQUARE: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

describe("createSupportSectionQuery", () => {
  test("returns the box corners counter-clockwise from the lowest angle about their centre", () => {
    const query = createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 });
    // x <= 3, z <= 2, x >= 1, z >= -1.
    assert.deepEqual(query([3, 2, -1, 1]), [
      { pair: [2, 3], tight: [2, 3], point: [1, -1] },
      { pair: [0, 3], tight: [0, 3], point: [3, -1] },
      { pair: [0, 1], tight: [0, 1], point: [3, 2] },
      { pair: [1, 2], tight: [1, 2], point: [1, 2] },
    ]);
  });

  test("merges a third plane through a corner into one vertex named by its lowest pair", () => {
    const query = createSupportSectionQuery({ normals: [...SQUARE, [1, 1]], minimumDirectionSine: 0.1 });
    const vertices = query([1, 1, 1, 1, 2]);
    assert.equal(vertices.length, 4);
    assert.deepEqual(vertices[2], { pair: [0, 1], tight: [0, 1, 4], point: [1, 1] });
  });

  test("answers a seeded query exactly as a fresh one", () => {
    const query = createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 });
    query([1, 1, 1, 1]);
    const fresh = createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 });
    assert.deepEqual(query([3, 2, -1, 1]), fresh([3, 2, -1, 1]));
    assert.deepEqual(query([5, 1, 0.5, 4]), fresh([5, 1, 0.5, 4]));
  });

  test("refuses weak corner pairs, empty or unbounded sections and overflowing intersections", () => {
    assert.throws(() => createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 1.5 })([1, 1, 1, 1]), /weak-support-boundary/);
    assert.throws(() => createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 })([-1, -1, -1, -1]), /positive-area polygon required/);
    assert.throws(() => createSupportSectionQuery({ normals: SQUARE.slice(0, 2), minimumDirectionSine: 0.1 })([1, 1]), /positive-area polygon required/);
    // Nearly parallel planes: z = (h1 - h0) / 1e-300 overflows.
    assert.throws(() => createSupportSectionQuery({ normals: [[1, 0], [1, 1e-300]], minimumDirectionSine: 0.1 })([1, 1e10]), /overflowed-support-intersection/);
  });
});
