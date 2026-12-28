import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MOBILITY_INPUTS } from "../../../executable/cases/internal/MOBILITY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeLongCane } from "./AutoMovieArchetypeLongCane";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const { mass: CANE_MASS, ...CANE_DIMS } = MOBILITY_INPUTS.LongCane;

describe("AutoMovieArchetypeLongCane", (): void => {
  test("holds the cane round the middle of the handle that tops its length", (): void => {
    const lengths = [0.7, 36 * INCH, 60 * INCH, 1.8] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        lengths.map((length, i) => [
          `c${i}`,
          AutoMovieArchetypeLongCane.part({ ...CANE_DIMS, kg: CANE_MASS, length }),
        ]),
      ),
    );
    try {
      lengths.forEach((length, i) => {
        const ref = { type: "reference", target: "part-model", id: `c${i}` } as const;
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const handleParts = scene.parts
          .map(({ id }) => id)
          .filter((id) => id === "handle" || id.startsWith("handle:"));
        const y = archetypeExtent(reader, "y");
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} long`);
        const handle = archetypeExtent(reader, "y", handleParts);
        assert.ok(Math.abs(handle.high - length) <= 1e-12, `${length} the handle on top`);
        const grip = affordances.find((a) => a.id === "grip");
        assert.ok(grip !== undefined && grip.surface?.type === "line");
        const gripLen: number = Math.abs(grip.surface.points[1]!.x - grip.surface.points[0]!.x);
        assert.ok(Math.abs(grip.frame.translation.y - (handle.low + handle.high) / 2) <= 1e-12, `${length} at the handle's middle`);
        assert.ok(Math.abs(gripLen - handle.size) <= 1e-12, `${length} the whole handle`);
        assert.ok(Math.abs(2 * grip.surface.radius - archetypeExtent(reader, "x", handleParts).size) <= 1e-12, `${length} around the handle`);
      });
    } finally {
      fixture.close();
    }
  });

  test("runs the red foot up from the floor tip to the white shaft", (): void => {
    const fixture = openPartFixture({
      cane: AutoMovieArchetypeLongCane.part({ ...CANE_DIMS, kg: CANE_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "cane" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      assert.ok(
        Math.abs(
          archetypeExtent(reader, "y", partsOf("footTube")).high -
            archetypeExtent(reader, "y", partsOf("white")).low,
        ) <= 1e-12,
        "the red foot meets the white",
      );
      assert.equal(affordances.find((a) => a.id === "tip")!.frame.translation.y, 0);
    } finally {
      fixture.close();
    }
  });
});
