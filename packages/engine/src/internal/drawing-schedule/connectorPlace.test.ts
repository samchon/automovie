import type { IAutoMovieBuiltConnector, IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { connectorPlace } from "./connectorPlace";

const ENVIRONMENT = {
  id: "site",
  buildings: [
    { id: "house", space: "house-root" },
    { id: "grounds", space: "yard" },
  ],
  spaces: [
    { id: "house-root", parent: null },
    { id: "hall", parent: "house-root" },
    { id: "loft", parent: "house-root" },
    { id: "attic", parent: "house-root" },
    { id: "yard", parent: null },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("lists every stop once in code-unit order with the building that owns them", (): void => {
  const connector = { from: "loft", to: "hall", landings: [{ space: "attic" }, { space: "hall" }] } as unknown as IAutoMovieBuiltConnector;
  assert.deepEqual(connectorPlace(ENVIRONMENT, connector), { kind: "connector", building: "house", stops: ["attic", "hall", "loft"] });
});

void test("names no building for stops in different units", (): void => {
  const connector = { from: "hall", to: "yard" } as unknown as IAutoMovieBuiltConnector;
  assert.deepEqual(connectorPlace(ENVIRONMENT, connector), { kind: "connector", building: null, stops: ["hall", "yard"] });
});
