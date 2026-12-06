import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { earClip } from "./earClip";

describe("earClip", () => {
  test("cuts a convex ring into n − 2 counter-clockwise triangles", () => {
    const square = [
      { x: 0, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 2 },
      { x: 0, y: 2 },
    ];
    assert.deepEqual(earClip(square, [0, 1, 2, 3]), [3, 0, 1, 1, 2, 3]);
  });

  test("keeps every boundary vertex of a straight subdivision", () => {
    const strip = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 2, y: 1 },
      { x: 0, y: 1 },
    ];
    const triangles: number[] = earClip(strip, [0, 1, 2, 3, 4]);
    assert.equal(triangles.length, 9);
    assert.ok(triangles.includes(1));
  });

  test("refuses a ring with no ear", () => {
    const line = [
      { x: 0, y: 0 },
      { x: 1, y: 0 },
      { x: 2, y: 0 },
      { x: 3, y: 0 },
    ];
    assert.throws(() => earClip(line, [0, 1, 2, 3]), /could not find a valid ear/);
  });
});
