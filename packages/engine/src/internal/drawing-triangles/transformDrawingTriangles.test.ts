import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { transformDrawingTriangles } from "./transformDrawingTriangles";

void test("moves every corner of every triangle by the matrix", (): void => {
  const translate: number[] = [1, 0, 0, 0, 0, 1, 0, 0, 0, 0, 1, 0, 1, 2, 3, 1];
  assert.deepEqual(
    transformDrawingTriangles(translate, [
      { a: { x: 0, y: 0, z: 0 }, b: { x: 1, y: 0, z: 0 }, c: { x: 0, y: 1, z: 0 } },
    ]),
    [{ a: { x: 1, y: 2, z: 3 }, b: { x: 2, y: 2, z: 3 }, c: { x: 1, y: 3, z: 3 } }],
  );
  assert.deepEqual(transformDrawingTriangles(translate, []), []);
});
