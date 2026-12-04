import { assert, test } from "../../../../test/src/support/unit";
import { AutoMovieArchetypeDeck } from "./AutoMovieArchetypeDeck";

test("keeps the deck surface centred between its two side stanchions", (): void => {
  const deck = AutoMovieArchetypeDeck.create({ length: 2, beam: 1.4 }).affordance("deck");
  assert.equal(deck.kind, "surface");
  assert.equal(deck.depth, 2);
  assert(deck.width !== undefined);
  assert(Math.abs(deck.width - 1.28) < 1e-12);
  assert.deepEqual(deck.frame.translation, { x: 0, y: 0, z: 0 });
});
