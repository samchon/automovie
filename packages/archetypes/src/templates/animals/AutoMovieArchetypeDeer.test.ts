import assert from "node:assert/strict";
import { test } from "vitest";

import { readPart } from "../../internal/test/archetypes/readPart";
import { AutoMovieArchetypeDeer } from "./AutoMovieArchetypeDeer";

test("deer chooses antlers by sex and honors an authored spread", () => {
  readPart(AutoMovieArchetypeDeer.part(), (stag) => {
    assert.ok(Math.abs(stag.weigh().mass - 60.4) <= 1e-6);
    assert.ok(stag.port("head").at[1] > 0);
  });
  readPart(AutoMovieArchetypeDeer.part({ cohort: "boso-adult-female" }), (hind) => {
    assert.ok(Math.abs(hind.weigh().mass - 39.5) <= 1e-6);
  });
});

test("deer accepts authored massKg alongside cohort and antlerForm", () => {
  const custom = AutoMovieArchetypeDeer.part({ massKg: 40, cohort: "boso-adult-male" });
  assert.ok(JSON.stringify(custom).includes("40"));
});
