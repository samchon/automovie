import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeWheelbarrow } from "./AutoMovieArchetypeWheelbarrow";

test("wheelbarrow exposes its handgrips, tray load and rolling front wheel", () => {
  readPart(AutoMovieArchetypeWheelbarrow.part(), (barrow) => {
    const sites = barrow.sites();
    assert.ok(sites.includes("leftGrip"));
    assert.ok(sites.includes("rightGrip"));
    assert.ok(sites.includes("load"));
    assert.ok(barrow.weigh().mass > 0);
    barrow.port("base", {});
  });
});
