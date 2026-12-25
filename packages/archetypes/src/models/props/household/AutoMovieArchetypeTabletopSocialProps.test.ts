import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

const { cardDeck, matchbox, matchStick, chessClock } =
  AutoMovieArchetypeTabletopSocialProps.REFERENCE;
type Changes = Partial<
  Record<AutoMovieArchetypeTabletopSocialProps.Dimension, number>
>;

const deck = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "cardDeck",
    ...cardDeck,
    ...changes,
  });

const box = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "matchbox",
    ...matchbox,
    ...changes,
  });

const match = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
    kind: "matchStick",
    ...matchStick,
    ...changes,
  });

const clock = (changes: Changes = {}): IAutoMovieModelDeclaration =>
  AutoMovieArchetypeTabletopSocialProps.create({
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
        ...AutoMovieArchetypeTabletopSocialProps.REFERENCE.singleCard,
        cards: 0,
      }),
      [],
    );
  });

  test("reports signs too wide for the clock's display", (): void => {
    const signed = (width: number): IAutoMovieModelDeclaration =>
      AutoMovieArchetypeTabletopSocialProps.create({
        kind: "chessClock",
        ...chessClock,
        sign: { width },
      });
    assert.ok(compiles(signed(0.3)));
    assert.ok(!compiles(signed(3)));
  });

  test("reports a button that sinks into the clock's case", (): void => {
    assert.ok(!compiles(clock({ buttonTravel: chessClock.buttonRise * 2 })));
  });
});
