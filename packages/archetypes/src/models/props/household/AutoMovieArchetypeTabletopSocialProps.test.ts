import assert from "node:assert/strict";
import { test } from "vitest";

import { assertArchetypeFault } from "../../../internal/test/archetypes/assertArchetypeFault";
import { AutoMovieArchetypeTabletopSocialProps } from "./AutoMovieArchetypeTabletopSocialProps";

const { REFERENCE, create, createDeckOfCards } = AutoMovieArchetypeTabletopSocialProps;

test("a deck of single cards gives each card an id of its own", (): void => {
  assert.deepEqual(
    createDeckOfCards({ ...REFERENCE.singleCard, cards: 3, id: "tarot" }).map(({ id }) => id),
    ["tarot0", "tarot1", "tarot2"],
  );
  assert.deepEqual(createDeckOfCards({ ...REFERENCE.singleCard, cards: 0 }), []);
});

test("a chess clock tells of signs too wide for its display", (): void => {
  assertArchetypeFault(
    create({ kind: "chessClock", ...REFERENCE.chessClock, sign: { width: 3 } }),
    "The reading fits across its display.",
  );
});
