import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { buildingOfAny } from "./buildingOfAny";

const ENVIRONMENT = {
  id: "site",
  buildings: [
    { id: "house", space: "house-root" },
    { id: "shed", space: "shed-root" },
  ],
  spaces: [
    { id: "house-root", parent: null },
    { id: "hall", parent: "house-root" },
    { id: "room", parent: "house-root" },
    { id: "shed-root", parent: null },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("names the one building unit owning every listed space", (): void => {
  assert.equal(buildingOfAny(ENVIRONMENT, ["hall", "room"]), "house");
});

void test("returns null when the spaces belong to different units", (): void => {
  assert.equal(buildingOfAny(ENVIRONMENT, ["hall", "shed-root"]), null);
});
