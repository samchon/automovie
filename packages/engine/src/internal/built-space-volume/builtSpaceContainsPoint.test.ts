import type { IAutoMovieBuiltSpace } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { builtSpaceContainsPoint } from "./builtSpaceContainsPoint";

const SLAB: IAutoMovieBuiltSpace = {
  id: "slab",
  kind: "room",
  parent: null,
  cells: [
    {
      id: "slab",
      planes: [
        { normal: { x: 0, y: 1, z: 0 }, offset: 3 },
        { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
      ],
    },
  ],
};

void test("admits points inside the stated volume and refuses the rest", (): void => {
  assert.equal(builtSpaceContainsPoint(SLAB, { x: 7, y: 1.5, z: -9 }), true);
  assert.equal(builtSpaceContainsPoint(SLAB, { x: 0, y: 3.5, z: 0 }), false);
  assert.equal(builtSpaceContainsPoint({ ...SLAB, cells: [] }, { x: 0, y: 1, z: 0 }), false);
});
