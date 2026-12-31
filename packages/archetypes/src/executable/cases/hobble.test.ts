import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { openPartFixture } from "../../internal/test/archetypes/openPartFixture";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import { AutoMovieArchetypeHobble } from "../../templates/animals/AutoMovieArchetypeHobble";

/** A cannon's radius, metres. */
const CANNON: number = 0.03;

/** A fore hobble: a cuff round each cannon and a strap between them. */
describe("a fore hobble", (): void => {
  test("stands its cuffs the strap's length apart and fits custom cuff sizes and mass", (): void => {
    const parts = {
      stock: AutoMovieArchetypeHobble.part({ cannon: CANNON, strap: 0.4 }),
      heavy: AutoMovieArchetypeHobble.part({
        cannon: 0.045,
        strap: 0.5,
        cuffWidth: 0.08,
        cuffThickness: 0.012,
        cordRadius: 0.01,
        massKg: 0.6,
      }),
    };
    const fixture = openPartFixture(parts);
    try {
      assertNear(fixture.port("stock", "leftCannon").at[0], 0.2, "left cuff at +X");
      assertNear(fixture.port("stock", "rightCannon").at[0], -0.2, "right cuff at -X");
      assert.deepEqual([...fixture.sites("stock")].sort(), ["leftCuff", "rightCuff"]);

      assertNear(fixture.port("heavy", "leftCannon").at[0], 0.25, "heavy left cuff");
      assertNear(fixture.port("heavy", "rightCannon").at[0], -0.25, "heavy right cuff");
      for (const [id, end] of [["stock", 0.164], ["heavy", 0.193]] as const) {
        const publication = requireArchetypeFixture(
          fixture.compiler.model.compile(AutoMovieArchetypePart.model(id, AutoMovieArchetypePart.use(parts[id]))),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(publication, { tables: ["extent"], sites: [] }),
        );
        const strapPart = publication.model.parts.find((part) => part.id.endsWith("strap"));
        assert.ok(strapPart);
        const strap = archetypeExtent(reader, "x", [strapPart.id]);
        assertNear(strap.low, -end, "strap begins at the inside face of the right cuff");
        assertNear(strap.high, end, "strap ends at the inside face of the left cuff");
      }
      const heavyExtent = fixture.extent("heavy");
      assertNear(heavyExtent.max.y - heavyExtent.min.y, 0.08, "heavy cuff width");
      assertNear(fixture.weigh("heavy").mass, 0.6, "heavy mass");
    } finally {
      fixture.close();
    }
  });
});
