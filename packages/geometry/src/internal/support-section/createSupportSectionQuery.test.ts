import assert from "node:assert/strict";
import { describe, test } from "vitest";
import { createSupportSectionQuery } from "./createSupportSectionQuery";

// Half-planes n . (x, z) <= h for +x, +z, -x and -z.
const SQUARE: [number, number][] = [[1, 0], [0, 1], [-1, 0], [0, -1]];

describe("createSupportSectionQuery", () => {
  test("returns the box corners counter-clockwise from the lowest angle about their centre", () => {
    const query = createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 });
    // x <= 3, z <= 2, x >= 1, z >= -1.
    const result = query([3, 2, -1, 1]);
    assert.ok(result.success);
    assert.deepEqual(result.value, [
      { pair: [2, 3], tight: [2, 3], point: [1, -1] },
      { pair: [0, 3], tight: [0, 3], point: [3, -1] },
      { pair: [0, 1], tight: [0, 1], point: [3, 2] },
      { pair: [1, 2], tight: [1, 2], point: [1, 2] },
    ]);
  });

  test("merges a third plane through a corner into one vertex named by its lowest pair", () => {
    const query = createSupportSectionQuery({ normals: [...SQUARE, [1, 1]], minimumDirectionSine: 0.1 });
    const result = query([1, 1, 1, 1, 2]);
    assert.ok(result.success);
    const vertices = result.value;
    assert.equal(vertices.length, 4);
    assert.deepEqual(vertices[2], { pair: [0, 1], tight: [0, 1, 4], point: [1, 1] });
  });

  test("answers a repeated query exactly as a fresh one", () => {
    const query = createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 });
    query([1, 1, 1, 1]);
    const fresh = createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 });
    assert.deepEqual(query([3, 2, -1, 1]), fresh([3, 2, -1, 1]));
    assert.deepEqual(query([5, 1, 0.5, 4]), fresh([5, 1, 0.5, 4]));
  });

  test("refuses weak corner pairs, empty or unbounded sections and overflowing intersections", () => {
    refuses(createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 1.5 })([1, 1, 1, 1]), /weak-support-boundary/);
    refuses(createSupportSectionQuery({ normals: SQUARE, minimumDirectionSine: 0.1 })([-1, -1, -1, -1]), /positive-area polygon required/);
    refuses(createSupportSectionQuery({ normals: SQUARE.slice(0, 2), minimumDirectionSine: 0.1 })([1, 1]), /positive-area polygon required/);
    // The strip 0 <= x <= 1 above z = -1 is closed by x + 1e-300 z <= 1e10, near z = 1e310.
    refuses(createSupportSectionQuery({ normals: [[1, 0], [1, 1e-300], [-1, 0], [0, -1]] })([1, 1e10, 0, 1]), /overflowed-support-intersection/);
  });

  test("keeps a corner of any angle when no smallest angle is asked", () => {
    // A square whose right side bends by one part in ten million at z = 0.
    const query = createSupportSectionQuery({ normals: [...SQUARE, [1, 1e-7]] });
    const result = query([1, 1, 1, 1, 1]);
    assert.ok(result.success);
    assert.deepEqual(result.value.map(({ tight }) => tight), [[2, 3], [0, 3], [0, 4], [1, 4], [1, 2]]);
    assert.deepEqual(result.value[2]!.point, [1, 0]);
  });

  test("cuts a body of a thousand planes into its thousand corners", () => {
    const count = 1000;
    const normals = Array.from({ length: count }, (_, i): [number, number] => {
      const angle = (2 * Math.PI * i) / count;
      return [Math.cos(angle), Math.sin(angle)];
    });
    const result = createSupportSectionQuery({ normals })(normals.map(() => 1));
    assert.ok(result.success);
    assert.equal(result.value.length, count);
    for (const { point } of result.value)
      assert.ok(Math.abs(Math.hypot(...point) - 1 / Math.cos(Math.PI / count)) <= 1e-12);
  });
});

function refuses(result: ReturnType<ReturnType<typeof createSupportSectionQuery>>, reason: RegExp): void {
  assert.ok(!result.success);
  assert.equal(result.value, null);
  assert.match(result.errors[0]!.reason, reason);
}
