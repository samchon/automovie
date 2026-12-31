import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeDonkey } from "./AutoMovieArchetypeDonkey";

test("donkey stands at its reference size with a default ear length", () => {
  readPart(AutoMovieArchetypeDonkey.part(), (donkey) => {
    assert.ok(Math.abs(donkey.weigh().mass - 151.4) <= 1e-6);
    assert.ok(donkey.sites().includes("saddle"));
    donkey.port("leftFore", { leftForeHumerus: -5 });
  });
});
