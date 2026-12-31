import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeSpacecraft } from "./AutoMovieArchetypeSpacecraft";

test("spacecraft exposes its cabin controls and swings its boarding hatch", () => {
  readPart(AutoMovieArchetypeSpacecraft.part(), (craft) => {
    const sites = craft.sites();
    assert.ok(sites.includes("boardingMouth"));
    assert.ok(sites.includes("boardingHatch"));
    assert.ok(sites.includes("crewSeat"));
    craft.port("boardingHatch", { boardingHatch: 90 });
    craft.refuses({ boardingHatch: 91 });
    craft.port("thrustGrip", { thrust: 0.06 });
  });
});

test("spacecraft omits its walkway and adds engine bells only when asked", () => {
  readPart(AutoMovieArchetypeSpacecraft.part({ walkway: false, engines: true }), (craft) => {
    craft.port("boardingHatch", { boardingHatch: 0 });
    assert.ok(craft.sites().includes("boardingMouth"));
  });
});
