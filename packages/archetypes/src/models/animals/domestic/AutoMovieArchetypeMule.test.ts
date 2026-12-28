import assert from "node:assert/strict";
import { test } from "vitest";

import { assertPartDualDetail } from "../../../internal/test/archetypes/assertPartDualDetail";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeMule } from "./AutoMovieArchetypeMule";

test("preserves both measured mule cohorts without assigning ears from sex", () => {
  // Velasquez Mosquera, Corrales Alvarez and Bespalhok Jacometo 2020, Acta Sci Anim Sci 42:e46379, Table 1:
  // the height at the withers, the thoracic perimeter and the weight, metres and kilograms.
  for (const [sex, withersHeight, girth, mass] of [
    ["female", 1.304, 1.4785, 275.36], ["male", 1.3528, 1.5258, 298.88],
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
    assertPartDualDetail({ mule });
  }
});
