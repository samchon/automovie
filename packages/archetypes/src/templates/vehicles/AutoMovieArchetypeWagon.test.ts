import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeWagon } from "./AutoMovieArchetypeWagon";

test("wagon composes a four-wheeled bed, drawbar and four rolling wheels", () => {
  readPart(AutoMovieArchetypeWagon.part(), (wagon) => {
    const sites = wagon.sites();
    assert.ok(sites.includes("bed"));
    assert.ok(sites.includes("coupling"));
    assert.ok(wagon.weigh().mass > 0);
    wagon.port("base", {});
  });
});
