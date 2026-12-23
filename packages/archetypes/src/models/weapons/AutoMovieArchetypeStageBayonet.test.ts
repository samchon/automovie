import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMovieCompilerLocation } from "@automovie/interface";
import assert from "node:assert/strict";
import { test } from "vitest";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";

const compiler = new AutoMovieCompiler();
const LOCATION: IAutoMovieCompilerLocation = {
  file: "src/models/weapons/AutoMovieArchetypeStageBayonet.test.ts",
  line: 1,
  column: 1,
};

test("slides its socket over the musket's barrel with half a millimetre to spare all round", (): void => {
  for (const barrelRadius of [undefined, 0.013]) {
    const musket = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLongGun.create({
          location: LOCATION,
          ...FIREARM_SIEGE_INPUTS.longGun.musket,
          model: "shortLand",
          ...(barrelRadius === undefined ? {} : { build: { barrelRadius } }),
        }),
      ),
    );
    const musketReader = requireArchetypeFixture(
      compiler.model.prepare(musket, { tables: ["extent"], sites: [] }),
    );
    const radius: number = archetypeExtent(musketReader, "x", ["barrel"]).size / 2;
    const bayonet = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageBayonet.create({
          location: LOCATION,
          ...(barrelRadius === undefined ? {} : { barrelRadius }),
        }),
      ),
    );
    const bayonetReader = requireArchetypeFixture(
      compiler.model.prepare(bayonet, { tables: ["extent"], sites: [] }),
    );
    const axis = bayonet.model.affordances.find((site) => site.id === "socket")!
      .frame.translation;
    for (const [side, along] of [
      ["left", "x"],
      ["right", "x"],
      ["upper", "z"],
      ["lower", "z"],
    ] satisfies [string, "x" | "z"][]) {
      const slab = archetypeExtent(bayonetReader, along, [`socket-${side}`]);
      const inner: number = Math.min(
        Math.abs(slab.low - axis[along]),
        Math.abs(slab.high - axis[along]),
      );
      assert.ok(Math.abs(inner - radius - 0.0005) <= 1e-12, side);
    }
  }
});

test("opens the socket at the crank's rear end, hung from the crank's top, and holds it at its middle", (): void => {
  const bayonet = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeStageBayonet.create({ location: LOCATION }),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(bayonet, { tables: ["extent"], sites: [] }),
  );
  const mouth = bayonet.model.affordances.find((site) => site.id === "socket")!
    .frame.translation;
  const crank = archetypeExtent(reader, "z", ["crank"]);
  assert.ok(Math.abs(mouth.z - crank.low) <= 1e-12);
  const walls: string[] = ["left", "right", "upper", "lower"].map(
    (side) => `socket-${side}`,
  );
  const height = archetypeExtent(reader, "y", walls);
  assert.ok(
    Math.abs(height.high - archetypeExtent(reader, "y", ["crank"]).high) <=
      1e-12,
  );
  const handle = bayonet.model.affordances.find((site) => site.id === "handle")!
    .frame.translation;
  assert.ok(Math.abs(handle.y - (height.low + height.high) / 2) <= 1e-12);
  assert.ok(Math.abs(handle.z - mouth.z) <= 1e-12);
});
