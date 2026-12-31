import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeShoppingTrolley } from "./AutoMovieArchetypeShoppingTrolley";

test("shopping trolley carries its basket load and push-bar grips on rolling castors", () => {
  readPart(AutoMovieArchetypeShoppingTrolley.part(), (trolley) => {
    const sites = trolley.sites();
    assert.ok(sites.includes("grip"));
    assert.ok(sites.includes("load"));
    assert.ok(sites.includes("leftGrip") && sites.includes("rightGrip"));
    assert.ok(Math.abs(trolley.weigh().mass - 23) <= 1e-6);
    trolley.port("base", {});
  });
});
