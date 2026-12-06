import type { IAutoMovieBuiltEnvironment } from "@automovie/interface";

import { assert, test } from "../../../../../tooling/test-runner/src/support/unit";

import { environmentAdjacentSpaces } from "./environmentAdjacentSpaces";

const ENVIRONMENT = {
  id: "house",
  spaces: [{ id: "hall" }, { id: "kitchen" }, { id: "first" }, { id: "roof" }, { id: "yard" }],
  boundaries: [
    { id: "front", spaces: ["hall"] },
    { id: "party", spaces: ["hall", "kitchen"] },
    { id: "back", spaces: ["kitchen", "yard"] },
  ],
  connectors: [
    { id: "stair", from: "hall", to: "roof", bidirectional: true, landings: [{ space: "first" }] },
    { id: "chute", from: "roof", to: "yard", bidirectional: false },
  ],
} as unknown as IAutoMovieBuiltEnvironment;

void test("joins boundary neighbours with the stops a connector reaches", (): void => {
  assert.deepEqual(environmentAdjacentSpaces(ENVIRONMENT, "hall"), ["kitchen", "first", "roof"]);
  assert.deepEqual(environmentAdjacentSpaces(ENVIRONMENT, "roof"), ["hall", "first", "yard"]);
});

void test("follows a one-way connector only forward", (): void => {
  assert.deepEqual(environmentAdjacentSpaces(ENVIRONMENT, "yard"), ["kitchen"]);
  assert.throws(() => environmentAdjacentSpaces(ENVIRONMENT, "cellar"), /has no logical space "cellar"/);
});
