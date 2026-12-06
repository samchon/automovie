import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentSpacePopulations } from "./environmentSpacePopulations";

const ENVIRONMENT = {
  id: "house",
  spaces: [
    { id: "house-root", parent: null },
    { id: "upper", parent: "house-root" },
    { id: "bedroom", parent: "upper" },
  ],
  populations: [
    { id: "chairs", space: "bedroom" },
    { id: "plants", space: "house-root" },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("lists the populations placed in a space or any descendant", (): void => {
  assert.deepEqual(environmentSpacePopulations(ENVIRONMENT, "upper"), [ENVIRONMENT.populations![0]]);
  assert.deepEqual(environmentSpacePopulations(ENVIRONMENT, "house-root"), ENVIRONMENT.populations);
});

void test("reads absent populations as none and refuses an undeclared space", (): void => {
  const bare = { ...ENVIRONMENT, populations: undefined } as unknown as IAutoMovieBuiltEnvironment;
  assert.deepEqual(environmentSpacePopulations(bare, "upper"), []);
  assert.throws(() => environmentSpacePopulations(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
