import type { IAutoMovieVector3 } from "@automovie/interface";

import { assert, test } from "../../../../../test/src/support/unit.ts";
import type { IResidentTriangle } from "./IResidentTriangle";
import { buildSeparationHierarchy } from "./buildSeparationHierarchy";

test("mesh separation keeps stable leaf order when the triangle centres tie", () => {
  const triangles: IResidentTriangle[] = Array.from({ length: 25 }, (_, id) => {
    const radius: number = 1 + (id % 3);
    const vertices: IAutoMovieVector3[] = [
      { x: -radius, y: -1, z: -1 },
      { x: radius, y: 1, z: 1 },
      { x: radius, y: -1, z: -1 },
    ];
    return {
      id,
      low: [-radius, -1, -1],
      high: [radius, 1, 1],
      centre: [0, 0, 0],
      vertices,
      reference: vertices,
    };
  });
  const root: ReturnType<typeof buildSeparationHierarchy> = buildSeparationHierarchy(triangles);
  assert.deepEqual(root.corners, [{ x: -3, y: -1, z: -1 }, { x: 3, y: 1, z: 1 }]);
  assert.ok(root.type === "branch" && root.left.type === "leaf" && root.right.type === "branch");
  assert.ok(root.right.left.type === "leaf" && root.right.right.type === "leaf");
  assert.deepEqual(root.left.triangles.map(({ id }) => id), [0, 1, 2, 3, 4, 5, 6, 7, 8, 9, 10, 11]);
  assert.deepEqual(root.right.left.triangles.map(({ id }) => id), [12, 13, 14, 15, 16, 17]);
  assert.deepEqual(root.right.right.triangles.map(({ id }) => id), [18, 19, 20, 21, 22, 23, 24]);
});
