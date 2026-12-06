import { archetypeExtent } from "../../../../../tooling/test-runner/src/support/archetypes/archetypeExtent";
import { assert, describe, test } from "../../../../../tooling/test-runner/src/support/unit";
import { createPlayingCardArchetype } from "./createPlayingCardArchetype";

describe("createPlayingCardArchetype", (): void => {
  test("lays a 2.5 by 3.5 inch poker card flat with its long edge along Z", (): void => {
    const card = createPlayingCardArchetype();
    assert.ok(Math.abs(archetypeExtent(card, "x").size - 0.0635) <= 1e-12);
    assert.ok(Math.abs(archetypeExtent(card, "z").size - 0.0889) <= 1e-12);
    const y = archetypeExtent(card, "y");
    assert.ok(Math.abs(y.low) <= 1e-12);
    assert.ok(Math.abs(card.affordance("top").frame.translation.y - y.high) <= 1e-12, "cards stack face to face");
  });
});
