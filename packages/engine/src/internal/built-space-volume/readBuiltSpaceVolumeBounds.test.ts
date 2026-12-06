import type { IAutoMovieBuiltSpace, IAutoMovieSubjectBox } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { readBuiltSpaceVolumeBounds } from "./readBuiltSpaceVolumeBounds";

const NAMED: IAutoMovieBuiltSpace = { id: "bay", kind: "room", parent: null, cells: [] };
const plain = (box: IAutoMovieSubjectBox | null): number[] | null =>
  box === null ? null : [box.min.x, box.min.y, box.min.z, box.max.x, box.max.y, box.max.z].map((value: number): number => value + 0);

void test("bounds every vertex of the cells' convex hulls", (): void => {
  const space: IAutoMovieBuiltSpace = {
    ...NAMED,
    cells: [
      {
        id: "box",
        planes: [
          { normal: { x: 1, y: 0, z: 0 }, offset: 2 },
          { normal: { x: -1, y: 0, z: 0 }, offset: 0 },
          { normal: { x: 0, y: 1, z: 0 }, offset: 3 },
          { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
          { normal: { x: 0, y: 0, z: 1 }, offset: 4 },
          { normal: { x: 0, y: 0, z: -1 }, offset: 1 },
        ],
      },
    ],
  };
  assert.deepEqual(plain(readBuiltSpaceVolumeBounds(space)), [0, 0, -1, 2, 3, 4]);
});

void test("prefers the shell's declared vertices and reads no volume as null", (): void => {
  const space: IAutoMovieBuiltSpace = {
    ...NAMED,
    shell: {
      vertices: [
        { x: 0, y: 0, z: 0 },
        { x: 2, y: -1, z: 5 },
      ],
      triangles: [],
    },
  };
  assert.deepEqual(readBuiltSpaceVolumeBounds(space), { min: { x: 0, y: -1, z: 0 }, max: { x: 2, y: 0, z: 5 } });
  assert.equal(readBuiltSpaceVolumeBounds(NAMED), null);
});
