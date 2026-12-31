import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeCat } from "./AutoMovieArchetypeCat";

test("cat stands as a bare four-legged animal at its reference mass", () => {
  readPart(AutoMovieArchetypeCat.part(), (cat) => {
    assert.ok(Math.abs(cat.weigh().mass - 4.5) <= 1e-6);
    assert.ok(cat.sites().includes("saddle"));
    cat.port("leftFore", { leftForeHumerus: -10 });
  });
});
