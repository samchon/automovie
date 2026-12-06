import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { prepareVertices } from "./prepareVertices";

describe("prepareVertices", () => {
  const vertices = prepareVertices("x", "y");

  test("sorts unordered points and returns the counter-clockwise hull", () => {
    const points = [
      { x: 2, y: 2 },
      { x: 0, y: 0 },
      { x: 1, y: 3 },
      { x: 1, y: 1 },
      { x: 2, y: 0 },
      { x: 0, y: 2 },
    ];
    const hull = vertices(points);
    assert.deepEqual(hull, [points[1], points[4], points[0], points[2], points[5]]);
    // Shoelace area of the pentagon: 4 for the square plus 1 for the cap.
    let twice: number = 0;
    for (let i: number = 0; i < hull.length; i++) {
      const a = hull[i]!;
      const b = hull[(i + 1) % hull.length]!;
      twice += a.x * b.y - b.x * a.y;
    }
    assert.equal(twice / 2, 5);
  });

  test("copies an input of fewer than two points as it is", () => {
    const one = [{ x: 3, y: 4 }];
    const copied = vertices(one);
    assert.deepEqual(copied, one);
    assert.notEqual(copied, one);
    assert.deepEqual(vertices([]), []);
  });

  test("does not reorder the caller's array", () => {
    const points = [{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }];
    vertices(points);
    assert.deepEqual(points, [{ x: 1, y: 0 }, { x: 0, y: 0 }, { x: 0, y: 1 }]);
  });
});
