import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { MOBILITY_INPUTS } from "../../../executable/cases/internal/MOBILITY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeUnits } from "../../core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeAxillaryCrutch } from "./AutoMovieArchetypeAxillaryCrutch";

const INCH: number = AutoMovieArchetypeUnits.INCH;
const { mass: REFERENCE_MASS, ...REFERENCE_DIMS } = MOBILITY_INPUTS.AxillaryCrutch;

describe("AutoMovieArchetypeAxillaryCrutch", (): void => {
  test("tops the crutch with its pad at the length and sets the handgrip's axis at its independent measured height", (): void => {
    const lengths = [45 * INCH, 61 * INCH] as const;
    const fixture = openPartFixture(
      Object.fromEntries(
        lengths.map((length, i) => [
          `c${i}`,
          AutoMovieArchetypeAxillaryCrutch.part({ ...REFERENCE_DIMS, kg: REFERENCE_MASS, length }),
        ]),
      ),
    );
    try {
      lengths.forEach((length, i) => {
        const ref = { type: "reference", target: "part-model", id: `c${i}` } as const;
        const reader = requireArchetypeFixture(
          fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
        );
        const scene = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "scene" }),
        );
        const affordances = requireArchetypeFixture(
          fixture.compiler.model.product(ref, { type: "affordances" }),
        );
        const partsOf = (name: string): string[] =>
          scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
        const site = (id: string) => {
          const found = affordances.find((a) => a.id === id);
          assert.ok(found, id);
          return found;
        };
        const y = archetypeExtent(reader, "y");
        assert.ok(Math.abs(y.low) <= 1e-12 && Math.abs(y.high - length) <= 1e-12, `${length} from the floor to the length`);
        assert.ok(Math.abs(site("pad").frame.translation.y - length) <= 1e-12, `${length} pad`);
        assert.ok(Math.abs(archetypeExtent(reader, "y", partsOf("pad")).high - length) <= 1e-12, `${length} the pad on top`);
        const grip: number = site("grip").frame.translation.y;
        assert.ok(Math.abs(grip - MOBILITY_INPUTS.AxillaryCrutch.gripHeight) <= 1e-12, `${length} grip`);
        const bar = archetypeExtent(reader, "y", partsOf("handgrip"));
        assert.ok(archetypeExtent(reader, "y", partsOf("shaft")).high < bar.low);
        const front = archetypeExtent(reader, "z", partsOf("frontRail"));
        const back = archetypeExtent(reader, "z", partsOf("backRail"));
        assert.ok(Math.abs(front.low - back.high - MOBILITY_INPUTS.AxillaryCrutch.gripLength) <= 1e-12);
        assert.ok(Math.abs((bar.low + bar.high) / 2 - grip) <= 1e-12, `${length} on the handgrip's axis`);
      });
    } finally {
      fixture.close();
    }
  });

  test("grips the handgrip across the shaft's diameter and stands the tip on the floor", (): void => {
    const fixture = openPartFixture({
      crutch: AutoMovieArchetypeAxillaryCrutch.part({ ...REFERENCE_DIMS, kg: REFERENCE_MASS }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "crutch" } as const;
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const shaftParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "shaft" || id.startsWith("shaft:"));
      const grip = affordances.find((a) => a.id === "grip");
      const tip = affordances.find((a) => a.id === "tip");
      assert.ok(grip !== undefined && tip !== undefined);
      assert.ok(grip.surface?.type === "line");
      const aperture: number = 2 * grip.surface.radius;
      assert.ok(Math.abs(aperture - archetypeExtent(reader, "x", shaftParts).size) <= 1e-12);
      assert.equal(tip.frame.translation.y, 0);
    } finally {
      fixture.close();
    }
  });
});
