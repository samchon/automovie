import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentSpaceConnectors } from "./environmentSpaceConnectors";

const ENVIRONMENT = {
  id: "house",
  spaces: [{ id: "ground" }, { id: "first" }, { id: "roof" }],
  connectors: [
    { id: "stair", from: "ground", to: "roof", landings: [{ space: "first" }] },
    { id: "ladder", from: "first", to: "roof" },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("lists the connectors that start, land or end in a space", (): void => {
  assert.deepEqual(environmentSpaceConnectors(ENVIRONMENT, "first"), ENVIRONMENT.connectors);
  assert.deepEqual(environmentSpaceConnectors(ENVIRONMENT, "ground"), [ENVIRONMENT.connectors[0]]);
});

void test("refuses an undeclared space", (): void => {
  assert.throws(() => environmentSpaceConnectors(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
