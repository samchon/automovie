import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypeHobble } from "../../models/animals/equid/AutoMovieArchetypeHobble";

/** A cannon's radius, metres. */
const CANNON: number = 0.03;

/** A fore hobble: a cuff round each cannon and a strap between them. */
describe("a fore hobble", (): void => {
  test("stands its cuffs the strap's length apart and fits custom cuff sizes and mass", (): void => {
    const fixture = openPartFixture({
      stock: AutoMovieArchetypeHobble.part({ cannon: CANNON, strap: 0.4 }),
      heavy: AutoMovieArchetypeHobble.part({
        cannon: 0.045,
        strap: 0.5,
        cuffWidth: 0.08,
        cuffThickness: 0.012,
        cordRadius: 0.01,
        massKg: 0.6,
      }),
    });
    try {
      assertNear(fixture.port("stock", "leftCannon").at[0], 0.2, "left cuff at +X");
      assertNear(fixture.port("stock", "rightCannon").at[0], -0.2, "right cuff at -X");
      assert.deepEqual([...fixture.sites("stock")].sort(), ["leftCuff", "rightCuff"]);

      assertNear(fixture.port("heavy", "leftCannon").at[0], 0.25, "heavy left cuff");
      assertNear(fixture.port("heavy", "rightCannon").at[0], -0.25, "heavy right cuff");
      const heavyExtent = fixture.extent("heavy");
      assertNear(heavyExtent.max.y - heavyExtent.min.y, 0.08, "heavy cuff width");
      assertNear(fixture.weigh("heavy").mass, 0.6, "heavy mass");
    } finally {
      fixture.close();
    }
  });
});
