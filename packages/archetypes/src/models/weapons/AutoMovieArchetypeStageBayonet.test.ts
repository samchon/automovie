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

test("opens the socket at the crank's rear end, hung from the crank's top, and holds it at its middle", (): void => {
  const bayonet = requireArchetypeFixture(AutoMovieArchetypeStageBayonet.create());
  const mouth = bayonet.affordance("socket").frame.translation;
  const crank = archetypeExtent(bayonet, "z", ["crank"]);
  assert.ok(Math.abs(mouth.z - crank.low) <= 1e-12);
  const walls: string[] = ["left", "right", "upper", "lower"].map((side) => `socket-${side}`);
  const height = archetypeExtent(bayonet, "y", walls);
  assert.ok(Math.abs(height.high - archetypeExtent(bayonet, "y", ["crank"]).high) <= 1e-12);
  const handle = bayonet.affordance("handle").frame.translation;
  assert.ok(Math.abs(handle.y - (height.low + height.high) / 2) <= 1e-12);
  assert.ok(Math.abs(handle.z - mouth.z) <= 1e-12);
});
