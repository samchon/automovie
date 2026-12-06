import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentSpaceBoundaries } from "./environmentSpaceBoundaries";

const ENVIRONMENT = {
  id: "house",
  spaces: [{ id: "hall" }, { id: "kitchen" }, { id: "attic" }],
  boundaries: [
    { id: "front", spaces: ["hall"] },
    { id: "party", spaces: ["hall", "kitchen"] },
    { id: "back", spaces: ["kitchen"] },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("lists the boundaries a space is bounded by, in declaration order", (): void => {
  assert.deepEqual(
    environmentSpaceBoundaries(ENVIRONMENT, "kitchen").map((boundary): string => boundary.id),
    ["party", "back"],
  );
  assert.deepEqual(environmentSpaceBoundaries(ENVIRONMENT, "attic"), []);
});

void test("refuses an undeclared space", (): void => {
  assert.throws(() => environmentSpaceBoundaries(ENVIRONMENT, "cellar"), /built environment "house" has no logical space "cellar"/);
});
