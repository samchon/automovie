import assert from "node:assert/strict";
import { test } from "vitest";

import { TABLETOP_INPUTS } from "../../../executable/cases/internal/TABLETOP_INPUTS";
import { archetypeExtent } from "../../../internal/test/archetypes/archetypeExtent";
import { markCentre } from "../../../internal/test/archetypes/markCentre";
import { openPartFixture } from "../../../internal/test/archetypes/openPartFixture";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { AutoMovieArchetypePlayingCard } from "./AutoMovieArchetypePlayingCard";

const { thickness: CARD_THICKNESS, mass: CARD_MASS } = TABLETOP_INPUTS.card;

test("prints a back inside its border on top and the suit on the underside", () => {
  const suits = ["hearts", "diamonds", "clubs", "spades"] as const;
  const fixture = openPartFixture(
    Object.fromEntries(
      suits.map((suit) => [
        suit,
        AutoMovieArchetypePlayingCard.part({
          thickness: CARD_THICKNESS,
          kg: CARD_MASS,
          suit,
          border: 0.004,
          pip: 0.03,
        }),
      ]),
    ),
  );
  try {
    for (const suit of suits) {
      const ref = { type: "reference", target: "part-model", id: suit } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["mesh"], sites: [] }),
      );
      const partsOf = (name: string): string[] =>
        scene.parts.map(({ id }) => id).filter((id) => id === name || id.startsWith(`${name}:`));
      const size = (parts: readonly string[], axis: 0 | 1 | 2): number => {
        let low: number = Infinity;
        let high: number = -Infinity;
        for (const part of parts) {
          const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part, state: {} }));
          for (let index = axis; index < mesh.positions.length; index += 3) {
            const value: number = mesh.positions[index]!;
            if (value < low) low = value;
            if (value > high) high = value;
          }
        }
        return high - low;
      };
      const backParts = partsOf("back");
      const suitParts = partsOf("suit");
      assert.ok(Math.abs(size(backParts, 0) - (0.0635 - 0.008)) <= 1e-9, `${suit} back width`);
      assert.ok(Math.abs(size(backParts, 2) - (0.0889 - 0.008)) <= 1e-9, `${suit} back length`);
      assert.ok(Math.abs(markCentre(reader, backParts[0]!).y - CARD_THICKNESS) <= 1e-4, `${suit} back on top`);
      assert.ok(size(suitParts, 2) > 0.9 * 0.03 && size(suitParts, 2) <= 0.03 + 1e-9, `${suit} sign ${size(suitParts, 2)}`);
      assert.ok(Math.abs(markCentre(reader, suitParts[0]!).y) <= 1e-4, `${suit} on the underside`);
    }
  } finally {
    fixture.close();
  }
});

test("card stock edits move the top socket and change the pinch and mass together", () => {
  const fixture = openPartFixture({
    original: AutoMovieArchetypePlayingCard.part({ thickness: 0.0003, kg: 0.0018 }),
    heavy: AutoMovieArchetypePlayingCard.part({ thickness: 0.00045, kg: 0.0024 }),
  });
  try {
    for (const [id, thickness, mass] of [
      ["heavy", 0.00045, 0.0024],
      ["original", 0.0003, 0.0018],
    ] as const) {
      const ref = { type: "reference", target: "part-model", id } as const;
      const scene = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "scene" }),
      );
      const affordances = requireArchetypeFixture(
        fixture.compiler.model.product(ref, { type: "affordances" }),
      );
      const reader = requireArchetypeFixture(
        fixture.compiler.model.prepare(ref, { tables: ["extent"], sites: [] }),
      );
      const cardParts = scene.parts
        .map(({ id: pid }) => pid)
        .filter((pid) => pid === "card" || pid.startsWith("card:"));
      const site = (name: string) => affordances.find((a) => a.id === name)!;
      assert.equal(fixture.weigh(id).mass, mass);
      const grip = site("grip");
      assert.ok(grip.surface?.type === "line");
      assert.ok(Math.abs(2 * grip.surface.radius - thickness) <= 1e-12);
      assert.equal(site("rest").frame.translation.y, 0);
      assert.equal(site("top").frame.translation.y, thickness);
      assert.ok(Math.abs(archetypeExtent(reader, "y", cardParts).size - thickness) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "x", cardParts).size - 0.0635) <= 1e-12);
      assert.ok(Math.abs(archetypeExtent(reader, "z", cardParts).size - 0.0889) <= 1e-12);
    }
  } finally {
    fixture.close();
  }
  refusePart(
    AutoMovieArchetypePlayingCard.part({ thickness: 0, kg: 0.0024 }),
    /thickness|positive|must be/i,
  );
});
