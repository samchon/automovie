import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { portSites } from "../../../internal/test/parts/portSites";
import { AutoMovieArchetypeStageFittedCarrier as Carrier } from "./AutoMovieArchetypeStageFittedCarrier";

test("stands a fitted stage carrier on y = 0 at its reference mass in both details", () => {
  const part = Carrier.part();
  assert.deepEqual(Object.keys(part.sites!).sort(), ["belt", "mouth", "opening", "seated"]);
  const fixture = openPartFixture({
    low: { part: portSites(part), detail: "low" },
    high: { part: portSites(part), detail: "high" },
  });
  try {
    for (const id of ["low", "high"]) {
      const { mass } = fixture.weigh(id);
      assert.ok(Math.abs(mass - Carrier.REFERENCE.mass!) <= 1e-6, `${id}: ${mass} kg`);
      const { min, max } = fixture.extent(id);
      assert.ok(Math.abs(min.y) <= 1e-6, `${id} foot at ${min.y}`);
      assert.ok(max.y > 0.8 && max.y < 1.1, `${id} height ${max.y}`);
    }
    const mouth = fixture.port("low", "site:mouth");
    const seated = fixture.port("low", "site:seated");
    const opening = fixture.port("low", "site:opening");
    const belt = fixture.port("low", "site:belt");
    assertTriple(mouth.out, [0, 1, 0], "mouth out");
    assertTriple(seated.out, [0, -1, 0], "seated out");
    assertTriple(opening.out, [0, -1, 0], "opening out");
    assertTriple(belt.out, [-1, 0, 0], "belt out");
    assert.ok(opening.at[1] > seated.at[1] && seated.at[1] > mouth.at[1]);
    assertTriple(fixture.port("high", "site:mouth").at, mouth.at, "high mouth");
  } finally {
    fixture.close();
  }
});
