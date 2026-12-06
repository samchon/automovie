import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentDescendantSpaces } from "./environmentDescendantSpaces";

const ENVIRONMENT = {
  id: "house",
  spaces: [
    { id: "house-root", parent: null },
    { id: "upper", parent: "house-root" },
    { id: "bedroom", parent: "upper" },
    { id: "Bath", parent: "upper" },
    { id: "garden", parent: null },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("lists a space and every descendant in code-unit order", (): void => {
  assert.deepEqual(environmentDescendantSpaces(ENVIRONMENT, "upper"), ["Bath", "bedroom", "upper"]);
  assert.deepEqual(environmentDescendantSpaces(ENVIRONMENT, "garden"), ["garden"]);
});

void test("refuses an undeclared space", (): void => {
  assert.throws(() => environmentDescendantSpaces(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
