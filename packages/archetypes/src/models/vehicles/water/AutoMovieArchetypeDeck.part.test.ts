import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPart } from "../../../internal/test/archetypes/readPart";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeDeck } from "./AutoMovieArchetypeDeck";

const STEEL: number = 7850;

/** A stretch of deck 2 m wide. */
const STRETCH = { length: 3, beam: 2 } as const;

/** The mass of a stretch with so many stanchions and lower rails a side, kilograms. */
function massOf(length: number, posts: number, rails: number): number {
  const post: number = 0.06 * 0.983 * 0.015;
  const toprail: number = Math.PI * (0.017 ** 2 - 0.0144 ** 2) * length;
  const rail: number = Math.PI * 0.0095 ** 2 * length;
  return STEEL * (2 * 0.02 * length + 2 * (posts * post + toprail + rails * rail));
}

function weighs(params: AutoMovieArchetypeDeck.IPartParams, expected: number): void {
  readPart(AutoMovieArchetypeDeck.part(params), (deck) => {
    const { mass } = deck.weigh();
    assert.ok(Math.abs(mass - expected) <= 1e-6 * expected, `${mass} instead of ${expected}`);
  });
}

test("lays a deck between two guardrails of the standard height", (): void =>
  readPart(AutoMovieArchetypeDeck.part(STRETCH), (deck) => {
    assert.deepEqual(deck.sites(), ["leftRail", "rightRail", "top"]);
    deck.stands("base", [0, 0, 0]);
    deck.stands("top", [0, 0, 0], [0, 1, 0]);
    deck.stands("leftRail", [0.97, 0.983, 0], [0, 1, 0]);
    deck.stands("rightRail", [-0.97, 0.983, 0], [0, 1, 0]);
    deck.spans([-1, -0.02, -1.5], [1, 1, 1.5]);
  }));

test("counts a deck's stanchions and rails by the greatest openings between them", (): void => {
  weighs(STRETCH, massOf(3, 3, 2));
  weighs({ ...STRETCH, length: 3.01 }, massOf(3.01, 4, 2));
  // Bars of 19 mm with 0.35 m between them fill 0.736 m by two, and with 0.34 m by three.
  weighs({ ...STRETCH, opening: 0.35 }, massOf(3, 3, 2));
  weighs({ ...STRETCH, opening: 0.34 }, massOf(3, 3, 3));
});

test("checks a guardrail against the standard that it answers to", (): void => {
  const colors = { plate: "#133057", guard: "#b8cc1a" };
  const { model, site } = prepareArchetype(AutoMovieArchetypeDeck.create({
    ...STRETCH, plate: 0.02, height: 0.9, guard: "specimen", colors,
  }));
  const palette = new Map(model.materials.map((material) => [material.id, material.baseColor.hex]));
  for (const [id, color] of [
    ["plate", colors.plate], ["toprail-left", colors.guard], ["toprail-right", colors.guard],
  ] as const) {
    const piece = model.parts.find((part) => part.id === id);
    assert.ok(piece, id);
    assert.equal(palette.get(piece.material ?? ""), color);
  }
  assertNear(site("leftRail").y, 0.883, "left rail");
  assertNear(site("rightRail").y, 0.883, "right rail");
  assertNear(site("top").y, 0, "walking surface");
  refusePart(AutoMovieArchetypeDeck.part({ ...STRETCH, height: 0.9 }), /ISO 5480/);
  refusePart(AutoMovieArchetypeDeck.part({ ...STRETCH, lowest: 0.24 }), /ISO 5480/);
  readPart(AutoMovieArchetypeDeck.part({ ...STRETCH, height: 0.9, guard: "specimen" }), (deck) =>
    deck.stands("leftRail", [0.97, 0.883, 0]),
  );
});

test("takes the beam of a deck from what uses it", (): void =>
  readPart(
    AutoMovieArchetypePart.use(AutoMovieArchetypeDeck.part({ length: 3, beam: { dimension: "wide" } }), {
      draw: { family: "ship", units: { wide: "m" }, fixed: { wide: 5 } },
    }),
    (deck) => deck.stands("leftRail", [2.47, 0.983, 0]),
  ));
