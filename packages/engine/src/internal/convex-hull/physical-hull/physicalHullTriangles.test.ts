import { assert, describe, test } from "../../../../../../tooling/test-runner/src/support/unit";
import { physicalHullTriangles } from "./physicalHullTriangles";

describe("physicalHullTriangles", () => {
  type Point = { x: number; y: number; z: number };
  const outward = (points: readonly Point[], triangles: number[]): boolean[] => {
    const centre = points.reduce(
      (sum: Point, p: Point) => ({
        x: sum.x + p.x / points.length,
        y: sum.y + p.y / points.length,
        z: sum.z + p.z / points.length,
      }),
      { x: 0, y: 0, z: 0 },
    );
    const result: boolean[] = [];
    for (let at = 0; at < triangles.length; at += 3) {
      const [a, b, c] = [triangles[at]!, triangles[at + 1]!, triangles[at + 2]!].map(
        (index: number) => points[index]!,
      );
      const u = { x: b!.x - a!.x, y: b!.y - a!.y, z: b!.z - a!.z };
      const v = { x: c!.x - a!.x, y: c!.y - a!.y, z: c!.z - a!.z };
      const n = {
        x: u.y * v.z - u.z * v.y,
        y: u.z * v.x - u.x * v.z,
        z: u.x * v.y - u.y * v.x,
      };
      result.push(
        n.x * (a!.x - centre.x) + n.y * (a!.y - centre.y) + n.z * (a!.z - centre.z) > 0,
      );
    }
    return result;
  };

  test("triangulates a tetrahedron counter clockwise from outside", () => {
    const points = [
      { x: 0, y: 0, z: 0 },
      { x: 1, y: 0, z: 0 },
      { x: 0, y: 1, z: 0 },
      { x: 0, y: 0, z: 1 },
      { x: 0.1, y: 0.1, z: 0.1 },
    ];
    const triangles = physicalHullTriangles(points, 1e-9);
    assert.equal(triangles.length, 12);
    assert.ok(!triangles.includes(4));
    assert.ok(outward(points.slice(0, 4), triangles).every(Boolean));
  });

  test("covers a cube with twelve triangles over its eight corners", () => {
    const cube = [0, 1].flatMap((x: number) =>
      [0, 1].flatMap((y: number) => [0, 1].map((z: number) => ({ x, y, z }))),
    );
    const triangles = physicalHullTriangles([...cube, { x: 0.5, y: 0.5, z: 0.5 }], 1e-9);
    assert.equal(triangles.length, 36);
    assert.deepEqual([...new Set(triangles)].sort(), [0, 1, 2, 3, 4, 5, 6, 7]);
    assert.ok(outward(cube, triangles).every(Boolean));
  });

  test("returns no triangles for points spanning no volume", () => {
    assert.deepEqual(
      physicalHullTriangles(
        [
          { x: 0, y: 0, z: 0 },
          { x: 1, y: 0, z: 0 },
          { x: 0, y: 1, z: 0 },
          { x: 1, y: 1, z: 0 },
        ],
        1e-9,
      ),
      [],
    );
  });
});
