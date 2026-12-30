import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../../executable/cases/internal/archetypeFamilyCompiler";
import { publishedParts } from "../../../executable/cases/internal/publishedParts";
import { assertArchetypeDetail } from "../../../internal/test/archetypes/assertArchetypeDetail";
import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { prepareArchetype } from "../../../internal/test/archetypes/prepareArchetype";
import { readPartPieces } from "../../../internal/test/archetypes/readPartPieces";
import { refusePart } from "../../../internal/test/archetypes/refusePart";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

const { REFERENCE, create, createDeckOfCards } = AutoMovieArchetypeTabletopSocialProps;

test("a deck of single cards gives each card an id of its own", (): void => {
  assert.deepEqual(
    createDeckOfCards(AutoMovieCompiler.collection, { ...REFERENCE.singleCard, cards: 3, id: "tarot" }).value.map(({ id }) => id),
    ["tarot0", "tarot1", "tarot2"],
  );
  assert.deepEqual(createDeckOfCards(AutoMovieCompiler.collection, { ...REFERENCE.singleCard, cards: 0 }), {
    success: true,
    value: [],
  });
});

test("keeps loose card identity when the caller deals the stack in reverse order", () => {
  const { deckOfCards } = AutoMovieArchetypeTabletopSocialProps;
  assert.deepEqual(deckOfCards(AutoMovieCompiler.collection, { cards: 0 }), { success: true, value: [] });
  for (const cards of [1, 3]) {
    const models = createDeckOfCards(AutoMovieCompiler.collection, { ...REFERENCE.singleCard, cards, id: "hand" });
    const parts = deckOfCards(AutoMovieCompiler.collection, { cards, id: "hand" });
    assert.ok(models.success && parts.success);
    const expected = cards === 1 ? ["hand0"] : ["hand2", "hand1", "hand0"];
    for (const dealt of [models.value, parts.value])
      assert.deepEqual([...dealt].reverse().map(({ id }) => id), expected);
  }
});

test("rejects invalid card hands and cut decks before declaring a partial stack", () => {
  for (const cards of [0, 1, 2.5, 0x1_0000_0000])
    for (const kind of ["cardHand", "cardDeck"] as const) {
      const declaration = kind === "cardHand"
        ? create({ ...REFERENCE.cardHand, kind, cards })
        : create({ ...REFERENCE.cardDeck, kind, cards });
      const result = archetypeFamilyCompiler.model.compile(declaration);
      assert.ok(!result.success && result.value);
      assert.deepEqual(result.value.model.parts, []);
      assert.ok(result.errors.some(({ path, value }) => path.endsWith("cards") && value === cards));
      assertArchetypeFault(declaration, "A stack needs at least two cards.");
      refusePart(AutoMovieArchetypeTabletopSocialProps.part({ kind, cards }), /cards/);
    }
});

test("a chess clock tells of signs too wide for its display", (): void => {
  assertArchetypeFault(
    create({ kind: "chessClock", ...REFERENCE.chessClock, sign: { width: 3 } }),
    "The reading fits across its display.",
  );
});

test("reports invalid loose card counts before making any models", () => {
  for (const cards of [-1, 2.5, 0x1_0000_0000]) {
    for (const result of [
      createDeckOfCards(AutoMovieCompiler.collection, { ...REFERENCE.singleCard, cards }),
      AutoMovieArchetypeTabletopSocialProps.deckOfCards(AutoMovieCompiler.collection, { cards }),
    ]) {
      assert.equal(result.success, false);
      assert.deepEqual(result.value, []);
      assert.deepEqual(result.errors.map(({ kind, path, value }) => [kind, path, value]), [
        ["parameter", "cards", cards],
      ]);
    }
  }
});

test("every dealt card carries the chosen stock, grips and fan pivot in high detail", () => {
  const stock = { ...REFERENCE.singleCard, cardWidth: 0.07, cardLength: 0.11, cardThickness: 0.0004, fanInset: 0.012 };
  const deck = createDeckOfCards(AutoMovieCompiler.collection, { ...stock, id: "hand", cards: 3, detail: "high" }, 32);
  assert.ok(deck.success);
  assert.equal(deck.value.length, 3);
  for (const [index, dealt] of deck.value.entries()) {
    const plain = create({ ...stock, kind: "singleCard", id: `hand${index}` }, 32);
    assert.ok(assertArchetypeDetail(plain, dealt).drawn.size > 0);
    const { site, affordance } = prepareArchetype(dealt);
    assertNear(affordance("ends").length!, 0.07, "short edge");
    assertNear(affordance("sides").length!, 0.11, "long edge");
    assertNear(site("pivotTop").x, 0.023, "fan inset across");
    assertNear(site("pivotTop").z, -0.043, "fan inset along");
    assertNear(site("pivotTop").y, 0.0004, "stock");
  }
});

test("the wider chess clock reading includes its dots and only the gaps between signs", () => {
  const custom = { reading: { left: "8:08", right: "1:1" }, sign: { width: 0.4, gap: 0.12, bar: 0.08 } } as const;
  const clock = { ...REFERENCE.chessClock, ...custom, kind: "chessClock" } as const;
  // Three digits of 0.4, one colon of 0.08, three gaps of 0.12, at 35 mm per unit.
  assertArchetypeFault(create({ ...clock, displayWidth: 0.057 }), "The reading fits");
  const { model } = prepareArchetype(create({ ...clock, displayWidth: 0.058 }));
  assert.equal(model.parts.filter(({ id }) => id.startsWith("displayLeftStroke")).length, 22);
  assert.equal(model.parts.filter(({ id }) => id.startsWith("displayRightStroke")).length, 6);
  const part = AutoMovieArchetypeTabletopSocialProps.part({ kind: "chessClock", ...custom });
  readPartPieces(part, (_, points) => {
    const xs = points("leftStroke").map(([x]) => x);
    assertNear(Math.min(...xs), 0.0213, "leftmost sign");
    assertNear(Math.max(...xs), 0.0787, "rightmost sign");
  });
});

test("keeps an empty matchbox usable and rejects fractional matches on both paths", () => {
  const kind = "matchbox";
  const box = (matches: number) => create({ ...REFERENCE.matchbox, kind, matches });
  const empty = prepareArchetype(box(0));
  const tray = publishedParts({ compiler: archetypeFamilyCompiler, publication: empty.publication }, "trayBody");
  assert.ok(tray.length > 1);
  assert.ok(tray.every((cell) => empty.model.parts.some(({ id }) => id === cell)));
  assertNear(empty.site("trayInside").y, 0.002, "empty tray floor");
  assertNear(empty.site("trayInside", { tray: [0.0175] }).z, 0.0175, "empty tray follows the slide");
  assert.ok(!empty.model.parts.some(({ id }) => id.startsWith("match") || /match(?:Head)?\d/.test(id)));
  const loaded = prepareArchetype(box(3));
  assertNear(loaded.site("trayInside").y, 0.0054, "tray floor plus one head diameter");
  assertNear(loaded.site("trayInside", { tray: [0.035] }).z, 0.035, "loaded tray at its stop");
  for (const name of ["match0", "match1", "match2", "matchHead0", "matchHead1", "matchHead2"])
    assert.ok(loaded.model.parts.some((part) => part.name === name), name);
  for (const matches of [-1, 2.5, 0x1_0000_0000]) {
    const faulty = box(matches);
    const result = archetypeFamilyCompiler.model.compile(faulty);
    assert.ok(!result.success && result.value);
    assert.deepEqual(result.errors.map(({ path, value }) => [path.split(".").at(-1), value]), [
      ["matches", matches],
    ]);
    assert.deepEqual(result.value.model.parts.map(({ id }) => id), empty.model.parts.map(({ id }) => id));
    assert.deepEqual(result.value.model.affordances, empty.model.affordances);
    assertArchetypeFault(faulty, "A box holds whole matches.");
    refusePart(AutoMovieArchetypeTabletopSocialProps.part({ kind, matches }), /matches/);
  }
});
