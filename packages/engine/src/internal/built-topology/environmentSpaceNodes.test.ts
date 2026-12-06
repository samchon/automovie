import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentSpaceNodes } from "./environmentSpaceNodes";

const ENVIRONMENT = {
  id: "house",
  spaces: [
    { id: "house-root", parent: null },
    { id: "hall", parent: "house-root" },
    { id: "garden", parent: null },
  ],
  elements: [
    { id: "sofa", model: "sofa", space: "hall" },
    { id: "frame", model: null, space: "hall" },
    { id: "slab", model: "slab", space: null },
    { id: "bench", model: "bench", space: "garden" },
  ],
  populations: [
    { space: "hall", set: { id: "chairs" } },
    { space: "garden", set: { id: "trees" } },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("names the modelled elements and population sets under a space", (): void => {
  assert.deepEqual(environmentSpaceNodes(ENVIRONMENT, "house-root"), ["house/sofa", "instance-set:chairs"]);
  assert.deepEqual(environmentSpaceNodes(ENVIRONMENT, "garden"), ["house/bench", "instance-set:trees"]);
});

void test("reads absent populations as none and refuses an undeclared space", (): void => {
  const bare = { ...ENVIRONMENT, populations: undefined } as unknown as IAutoMovieBuiltEnvironment;
  assert.deepEqual(environmentSpaceNodes(bare, "hall"), ["house/sofa"]);
  assert.throws(() => environmentSpaceNodes(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
