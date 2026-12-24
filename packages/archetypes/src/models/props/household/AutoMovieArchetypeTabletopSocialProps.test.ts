import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

const { cardDeck, matchbox, matchStick, chessClock } =
  AutoMovieArchetypeTabletopSocialProps.REFERENCE;
const FILE =
  "src/models/props/household/AutoMovieArchetypeTabletopSocialProps.test.ts";

type Changes = Partial<
  Record<AutoMovieArchetypeTabletopSocialProps.Dimension, number>
>;

const deck = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 18, column: 3 },
    kind: "cardDeck",
    ...cardDeck,
    ...changes,
  });

const box = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 26, column: 3 },
    kind: "matchbox",
    ...matchbox,
    ...changes,
  });

const match = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 34, column: 3 },
    kind: "matchStick",
    ...matchStick,
    ...changes,
  });

const clock = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    location: { file: FILE, line: 42, column: 3 },
    kind: "chessClock",
    ...chessClock,
    ...changes,
  });

const compiles = (declaration: IAutoMovieModelDeclaration): boolean =>
  compiler.model.compile(declaration).success;

describe("AutoMovieArchetypeTabletopSocialProps", (): void => {
  test("builds each prop from its reference layout", (): void => {
    assert.ok(compiles(deck()));
    assert.ok(
      compiles(
        AutoMovieArchetypeTabletopSocialProps.create({
          location: { file: FILE, line: 56, column: 9 },
          kind: "cardHand",
          ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.cardHand,
        }),
      ),
    );
    assert.ok(compiles(box()));
    assert.ok(compiles(match()));
    assert.ok(compiles(clock()));
  });

  test("reports a dimension of another prop", (): void => {
    assert.ok(!compiles(deck({ wall: matchbox.wall })));
    assert.ok(!compiles(box({ cardWidth: cardDeck.cardWidth })));
    assert.ok(!compiles(match({ trayTravel: matchbox.trayTravel })));
    assert.ok(!compiles(clock({ wall: matchbox.wall })));
  });

  test("declares a deck of single cards, each with an id of its own", (): void => {
    const cards = AutoMovieArchetypeTabletopSocialProps.createDeckOfCards({
      location: { file: FILE, line: 76, column: 19 },
      ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard,
      cards: 3,
      id: "tarot",
    });
    assert.deepEqual(
      cards.map(({ id }) => id),
      ["tarot0", "tarot1", "tarot2"],
    );
    assert.ok(cards.every(compiles));
    // A deck of none is an empty list and no error.
    assert.deepEqual(
      AutoMovieArchetypeTabletopSocialProps.createDeckOfCards({
        location: { file: FILE, line: 88, column: 7 },
        ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard,
        cards: 0,
      }),
      [],
    );
  });

  test("reports a button that sinks into the clock's case", (): void => {
    assert.ok(!compiles(clock({ buttonTravel: chessClock.buttonRise * 2 })));
  });
});
