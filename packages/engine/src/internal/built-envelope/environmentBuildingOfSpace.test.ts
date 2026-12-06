import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentBuildingOfSpace } from "./environmentBuildingOfSpace";

const ENVIRONMENT = {
  id: "site",
  buildings: [{ id: "house", space: "house-root" }],
  spaces: [
    { id: "house-root", parent: null },
    { id: "upper", parent: "house-root" },
    { id: "bedroom", parent: "upper" },
    { id: "garden", parent: null },
    { id: "loop-a", parent: "loop-b" },
    { id: "loop-b", parent: "loop-a" },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("finds the building unit owning a space or its nearest ancestor", (): void => {
  assert.equal(environmentBuildingOfSpace(ENVIRONMENT, "bedroom"), "house");
  assert.equal(environmentBuildingOfSpace(ENVIRONMENT, "house-root"), "house");
});

void test("refuses an unowned space, a parent cycle and an undeclared space", (): void => {
  assert.throws(() => environmentBuildingOfSpace(ENVIRONMENT, "garden"), /has no building unit owning logical space "garden"/);
  assert.throws(() => environmentBuildingOfSpace(ENVIRONMENT, "loop-a"), /has no building unit owning logical space "loop-a"/);
  assert.throws(() => environmentBuildingOfSpace(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
