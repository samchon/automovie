import assert from "node:assert/strict";
import { test } from "vitest";
import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";


import { requireConnector } from "./requireConnector";

void test("returns the declared connector and refuses an undeclared one", (): void => {
  const environment = {
    id: "house",
    connectors: [{ id: "stair" }, { id: "lift" }],
  } as unknown as IAutoMovieBuiltEnvironment;
  assert.equal(requireConnector(environment, "lift"), environment.connectors[1]);
  assert.throws(() => requireConnector(environment, "ramp"), /built environment "house" has no connector "ramp"/);
});
