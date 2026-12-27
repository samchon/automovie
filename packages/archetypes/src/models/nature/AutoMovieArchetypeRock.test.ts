import assert from "node:assert/strict";
import { test } from "vitest";

import { assertDetailSelection } from "../../internal/test/archetypes/assertDetailSelection";
import { AutoMovieArchetypeRock as Rock } from "./AutoMovieArchetypeRock";

test("Rock selects a detailed irregular stone without changing physical parts", () => {
  assertDetailSelection(
    (options) =>
      Rock.create({ kind: "boulder", form: "irregular", outline: "0123456789abcdef", ...options }, 1),
    "stone",
    [],
  );
});

test("Rock leaves a stone worn to a ball the same in high detail", () => {
  const ball = { kind: "cobble", form: "ball" } as const;
  assert.deepEqual(Rock.create({ ...ball, detail: "high" }, 1), Rock.create(ball, 1));
});
