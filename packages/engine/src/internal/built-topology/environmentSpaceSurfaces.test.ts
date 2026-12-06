import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentSpaceSurfaces } from "./environmentSpaceSurfaces";

const ENVIRONMENT = {
  id: "house",
  spaces: [
    { id: "house-root", parent: null },
    { id: "hall", parent: "house-root" },
    { id: "garden", parent: null },
  ],
  surfaces: [
    { space: "hall", surface: { id: "hall-floor" } },
    { space: "house-root", surface: { id: "roof" } },
    { space: "garden", surface: { id: "lawn" } },
  ],
  walkable: ["hall-floor", "lawn"],
} as unknown as IAutoMovieBuiltEnvironment;

void test("lists the surfaces under a space with their walkability", (): void => {
  assert.deepEqual(environmentSpaceSurfaces(ENVIRONMENT, "house-root"), [
    { space: "hall", surface: "hall-floor", walkable: true },
    { space: "house-root", surface: "roof", walkable: false },
  ]);
  assert.deepEqual(environmentSpaceSurfaces(ENVIRONMENT, "hall"), [{ space: "hall", surface: "hall-floor", walkable: true }]);
  assert.throws(() => environmentSpaceSurfaces(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
