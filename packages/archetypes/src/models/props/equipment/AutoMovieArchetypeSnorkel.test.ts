import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { ACCESSORY_INPUTS } from "../../../executable/cases/internal/ACCESSORY_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypeSnorkel } from "./AutoMovieArchetypeSnorkel";

describe("AutoMovieArchetypeSnorkel", (): void => {
  test("runs the barrel up from the mouthpiece's level to the top opening that caps it", (): void => {
    const fixture = openPartFixture({
      snorkel: AutoMovieArchetypeSnorkel.part({ length: 0.36, kg: 0.15 }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "snorkel" } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const barrelParts = scene.parts
        .map(({ id }) => id)
        .filter((id) => id === "barrel" || id.startsWith("barrel:"));
      const barrel = archetypeExtent(reader, "y", barrelParts);
      const topAffordance = affordances.find(({ id }) => id === "top");
      assert.ok(topAffordance !== undefined);
      const top = topAffordance.frame.translation;
      assert.ok(
        Math.abs(barrel.low) <= 1e-12 && Math.abs(barrel.high - top.y) <= 1e-12,
        "up to the opening",
      );
      const x = archetypeExtent(reader, "x", barrelParts);
      const z = archetypeExtent(reader, "z", barrelParts);
      assert.ok(
        Math.abs((x.low + x.high) / 2 - top.x) <= 1e-12 &&
          Math.abs((z.low + z.high) / 2 - top.z) <= 1e-12,
        "the opening caps the barrel",
      );
    } finally {
      fixture.close();
    }
  });

  test("is worn at the mouthpiece's open end, the model's origin, the mouthpiece reaching the barrel's foot", (): void => {
    const { length, mass } = ACCESSORY_INPUTS.snorkel;
    const fixture = openPartFixture({
      snorkel: AutoMovieArchetypeSnorkel.part({ length, kg: mass }),
    });
    try {
      const ref = { type: "reference", target: "part-model", id: "snorkel" } as const;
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
      const wearAffordance = affordances.find(({ id }) => id === "wear");
      assert.ok(wearAffordance !== undefined);
      const wear = wearAffordance.frame.translation;
      assert.deepEqual([wear.x, wear.y, wear.z], [0, 0, 0]);
      const mouth = archetypeExtent(reader, "x", partsOf("mouthpiece"));
      const barrel = archetypeExtent(reader, "x", partsOf("barrel"));
      // A straight mouthpiece from the origin to the barrel's foot is centred half way to the barrel's axis.
      assert.ok(
        Math.abs((mouth.low + mouth.high) / 2 - (barrel.low + barrel.high) / 4) <= 1e-9,
        "the mouthpiece reaches the barrel's foot",
      );
    } finally {
      fixture.close();
    }
  });
});
