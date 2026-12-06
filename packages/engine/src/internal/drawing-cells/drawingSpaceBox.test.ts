import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { drawingSpaceBox } from "./drawingSpaceBox";

const plane = (x: number, y: number, z: number, offset: number) => ({ normal: { x, y, z }, offset });
const BOX_CELL = {
  planes: [plane(1, 0, 0, 1), plane(-1, 0, 0, 0), plane(0, 1, 0, 2), plane(0, -1, 0, 0), plane(0, 0, 1, 3), plane(0, 0, -1, 0)],
};

void test("bounds a shell by its vertices", (): void => {
  const space = {
    cells: [],
    shell: { vertices: [{ x: 1, y: 0, z: 2 }, { x: -1, y: 3, z: 0 }] },
  } as unknown as IAutoMovieBuiltSpace;
  assert.deepEqual(drawingSpaceBox(space), { min: { x: -1, y: 0, z: 0 }, max: { x: 1, y: 3, z: 2 } });
});

void test("bounds axis-aligned cells and refuses an empty or oblique cell set", (): void => {
  const boxed = drawingSpaceBox({ cells: [BOX_CELL] } as unknown as IAutoMovieBuiltSpace);
  assert.deepEqual(boxed?.max, { x: 1, y: 2, z: 3 });
  assert.equal(drawingSpaceBox({ cells: [] } as unknown as IAutoMovieBuiltSpace), null);
  assert.equal(drawingSpaceBox({ cells: [{ planes: [plane(1, 1, 0, 1)] }] } as unknown as IAutoMovieBuiltSpace), null);
});
