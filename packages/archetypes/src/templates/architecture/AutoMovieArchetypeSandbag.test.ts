import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeSandbag } from "./AutoMovieArchetypeSandbag";

test("declares a sandbag with top, edge and end sites", () => {
  readPart(AutoMovieArchetypeSandbag.part(), (bag) => {
    assert.ok(Math.abs(bag.weigh().mass - 18) <= 1e-6);
    for (const site of ["top", "edge", "leftEnd", "rightEnd"]) {
      assert.ok(bag.sites().includes(site), site);
    }
  });
});

test("declares a sagging sandbag exposing sandbagSag while preserving mass", () => {
  readPart(AutoMovieArchetypeSandbag.part({ sag: 0.04, mass: 15 }), (bag) => {
    assert.ok(Math.abs(bag.weigh().mass - 15) <= 1e-6);
    for (const site of ["top", "edge", "leftEnd", "rightEnd"]) {
      assert.ok(bag.sites().includes(site), site);
    }
  });
});

test("refuses chamfers that consume the bag height or flat top", () => {
  refusePart(
    AutoMovieArchetypeSandbag.part({ height: 0.1, edge: 0.05 }),
    /upright|edge/i,
  );
  refusePart(
    AutoMovieArchetypeSandbag.part({ width: 0.1, edge: 0.05 }),
    /flat|top|edge/i,
  );
});
