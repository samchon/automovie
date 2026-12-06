import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentContainsPoint } from "./environmentContainsPoint";

const ENVIRONMENT = {
  id: "house",
  spaces: [
    { id: "house-root", kind: "building", parent: null, cells: [] },
    {
      id: "ground",
      kind: "storey",
      parent: "house-root",
      cells: [
        {
          id: "ground",
          planes: [
            { normal: { x: 0, y: 1, z: 0 }, offset: 3 },
            { normal: { x: 0, y: -1, z: 0 }, offset: 0 },
          ],
        },
      ],
    },
    { id: "garden", kind: "site", parent: null, cells: [] },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("admits a point inside any space of the subtree", (): void => {
  assert.equal(environmentContainsPoint(ENVIRONMENT, "house-root", { x: 0, y: 1, z: 0 }), true);
  assert.equal(environmentContainsPoint(ENVIRONMENT, "house-root", { x: 0, y: 4, z: 0 }), false);
  assert.equal(environmentContainsPoint(ENVIRONMENT, "garden", { x: 0, y: 1, z: 0 }), false);
});

void test("refuses an undeclared space", (): void => {
  assert.throws(() => environmentContainsPoint(ENVIRONMENT, "cellar", { x: 0, y: 0, z: 0 }), /has no logical space "cellar"/);
});
