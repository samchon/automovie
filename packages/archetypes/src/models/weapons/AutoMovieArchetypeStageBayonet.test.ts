import assert from "node:assert/strict";
import { test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";

test("slides its socket over the musket's barrel with half a millimetre to spare all round", (): void => {
  const musket = requireArchetypeFixture(AutoMovieArchetypeLongGun.create({ kind: "musket" }));
  const radius: number = archetypeExtent(musket, "x", ["barrel"]).size / 2;
  const bayonet = requireArchetypeFixture(AutoMovieArchetypeStageBayonet.create());
  const axis = bayonet.affordance("socket").frame.translation;
  for (const [side, along] of [["left", "x"], ["right", "x"], ["upper", "z"], ["lower", "z"]] satisfies [string, "x" | "z"][]) {
    const slab = archetypeExtent(bayonet, along, [`socket-${side}`]);
    const inner: number = Math.min(Math.abs(slab.low - axis[along]), Math.abs(slab.high - axis[along]));
    assert.ok(Math.abs(inner - radius - 0.0005) <= 1e-12, side);
  }
});
