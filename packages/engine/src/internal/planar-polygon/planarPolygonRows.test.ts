import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { planarPolygonRows } from "./planarPolygonRows";

function holds(rows: { a: [number, number]; b: number }[], x: number, y: number): boolean {
  return rows.every(({ a, b }) => a[0] * x + a[1] * y <= b);
}

describe("planarPolygonRows", () => {
  const square = [{ x: -1, y: -1 }, { x: -1, y: 1 }, { x: 1, y: 1 }, { x: 1, y: -1 }];

  test("gives one unit left-normal row per clockwise edge", () => {
    const rows = planarPolygonRows(square);
    assert.equal(rows.length, 4);
    // The first edge runs up x = -1: -x <= 1.
    assert.deepEqual(rows[0], { a: [-1, 0], b: 1 });
    // The second runs right along y = 1: y <= 1, its x coefficient a signed zero.
    assert.ok(rows[1]!.a[0] === 0 && rows[1]!.a[1] === 1 && rows[1]!.b === 1);
    assert.equal(holds(rows, 0, 0), true);
    assert.equal(holds(rows, 1, -1), true);
    assert.equal(holds(rows, 3, 0), false);
    assert.equal(holds(rows, 0, -1.01), false);
  });

  test("boxes a single vertex", () => {
    assert.deepEqual(planarPolygonRows([{ x: 0.25, y: -0.5 }]), [
      { a: [1, 0], b: 0.25 },
      { a: [0, 1], b: -0.5 },
      { a: [-1, 0], b: -0.25 },
      { a: [0, -1], b: 0.5 },
    ]);
  });

  test("holds a segment's line between its end caps", () => {
    const rows = planarPolygonRows([{ x: 0, y: 0 }, { x: 1, y: 0 }]);
    assert.equal(holds(rows, 0.5, 0), true);
    assert.equal(holds(rows, 0.5, 0.01), false);
    assert.equal(holds(rows, -0.01, 0), false);
    assert.equal(holds(rows, 1.01, 0), false);
  });

  test("boxes the midpoint of a segment no longer than twice the margin", () => {
    assert.deepEqual(planarPolygonRows([{ x: 0, y: 0 }, { x: 0.2, y: 0 }], 0.1), [
      { a: [1, 0], b: 0.1 },
      { a: [0, 1], b: 0 },
      { a: [-1, 0], b: -0.1 },
      { a: [0, -1], b: -0 },
    ]);
  });
});
