import assert from "node:assert/strict";
import { test } from "vitest";

import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";

test("mule preserves both measured cohorts without assigning ears from sex", () => {
  for (const [sex, withersHeight, girth, mass] of [
    ["female", 1.304, 1.4785, 275.36],
    ["male", 1.3528, 1.5258, 298.88],
  ] as const) {
    const measures = AutoMovieArchetypeMule.MEASURES[sex];
    assert.ok(Math.abs(measures.withersHeight - withersHeight) <= 1e-12, sex);
    assert.ok(Math.abs(measures.girth - girth) <= 1e-12, sex);
    assert.ok(Math.abs(measures.mass - mass) <= 1e-12, sex);
    const mule = AutoMovieArchetypeMule.part({
      withersHeight: measures.withersHeight,
      girth: measures.girth,
      massKg: measures.mass,
    });
    const fixture = openPartFixture({ mule });
    try {
      assert.ok(Math.abs(fixture.weigh("mule").mass - mass) <= 1e-9, sex);
      assert.ok(fixture.sites("mule").includes("saddle"), sex);
    } finally {
      fixture.close();
    }
  }
});
