import { AutoMovieCompiler } from "@automovie/compiler";
import type { IAutoMoviePartUse } from "@automovie/interface";
import assert from "node:assert/strict";
import { afterAll, test } from "vitest";

import { AutoMovieArchetypePart as A } from "../core/AutoMovieArchetypePart";

import { FIREARM_SIEGE_INPUTS } from "../../executable/cases/internal/FIREARM_SIEGE_INPUTS";
import { requireDrawnFaults } from "../../executable/cases/internal/requireDrawnFaults";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeLongGun } from "./AutoMovieArchetypeLongGun";
import { AutoMovieArchetypeStageBayonet } from "./AutoMovieArchetypeStageBayonet";

const compiler = new AutoMovieCompiler({ capacity: 64 * 1024 * 1024 });
afterAll(() => compiler.close());
test("slides its socket over the musket's barrel with half a millimetre to spare all round", (): void => {
  for (const barrelRadius of [undefined, 0.013]) {
    const musket = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeLongGun.create({
          ...FIREARM_SIEGE_INPUTS.longGun.musket,
          model: "shortLand",
          ...(barrelRadius === undefined ? {} : { build: { barrelRadius } }),
        }),
      ),
    );
    const musketReader = requireArchetypeFixture(
      compiler.model.prepare(musket, { tables: ["extent"], sites: [] }),
    );
    // Flat faces lie above and below the bore at the barrel's stated radius. The
    // corners at its sides stand a few hundredths of a millimetre farther out.
    const radius: number = archetypeExtent(musketReader, "y", ["barrel"]).size / 2;
    const bayonet = requireArchetypeFixture(
      compiler.model.compile(
        AutoMovieArchetypeStageBayonet.create({
          ...(barrelRadius === undefined ? {} : { barrelRadius }),
        }),
      ),
    );
    const bayonetReader = requireArchetypeFixture(
      compiler.model.prepare(bayonet, { tables: ["extent"], sites: [] }),
    );
    const axis = bayonet.model.affordances.find((site) => site.id === "mount")!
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

test("takes the musket's stud into its slot with the socket's front end at the muzzle", (): void => {
  const musket = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeLongGun.create({
        ...FIREARM_SIEGE_INPUTS.longGun.musket,
        model: "shortLand",
      }),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(musket, { tables: ["extent"], sites: [] }),
  );
  const { slot, slotEnd, socket, gap, wall } =
    AutoMovieArchetypeStageBayonet.BUILD;
  const muzzle: number = musket.model.affordances.find(
    (site) => site.id === "bayonet",
  )!.frame.translation.z;
  const along = archetypeExtent(reader, "z", ["stud"]);
  assert.ok(archetypeExtent(reader, "x", ["stud"]).size < slot);
  assert.ok(muzzle - along.high > slotEnd);
  assert.ok(muzzle - along.low < socket);
  // It stands on the barrel and up through the socket's wall.
  const barrel = archetypeExtent(reader, "y", ["barrel"]);
  const up = archetypeExtent(reader, "y", ["stud"]);
  assert.ok(Math.abs(up.low - barrel.high) <= 1e-9);
  assert.ok(up.size > gap + wall);
});

test("opens the socket at the crank's rear end, hung from the crank's top, and holds it at its middle", (): void => {
  const bayonet = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeStageBayonet.create({}),
    ),
  );
  const reader = requireArchetypeFixture(
    compiler.model.prepare(bayonet, { tables: ["extent"], sites: [] }),
  );
  const mouth = bayonet.model.affordances.find((site) => site.id === "mount")!
    .frame.translation;
  const crank = archetypeExtent(reader, "z", ["crank"]);
  const socketLower = archetypeExtent(reader, "z", ["socket-lower"]);
  assert.ok(Math.abs(crank.low - socketLower.high) <= 1e-12);
  const walls: string[] = ["left", "right", "upper", "lower"].map(
    (side) => `socket-${side}`,
  );
  const height = archetypeExtent(reader, "y", walls);
  assert.ok(
    Math.abs(height.high - archetypeExtent(reader, "y", ["crank"]).high) <=
      1e-12,
  );
  const handle = bayonet.model.affordances.find((site) => site.id === "grip")!
    .frame.translation;
  assert.ok(Math.abs(handle.y - (height.low + height.high) / 2) <= 1e-12);
  assert.ok(Math.abs(handle.z - mouth.z) <= 1e-12);
});

test("reports a nonpositive blade or barrel radius", (): void => {
  requireDrawnFaults(
    compiler.model.compile(
      AutoMovieArchetypeStageBayonet.create({ build: { blade: 0 } }),
    ),
  );
  requireDrawnFaults(
    compiler.model.compile(
      AutoMovieArchetypeStageBayonet.create({ barrelRadius: 0 }),
    ),
  );
});

test("declares pure part variants", () => {
  const session: AutoMovieCompiler = new AutoMovieCompiler();
  const changes = (root: IAutoMoviePartUse): boolean =>
    requireArchetypeFixture(session.update(A.model("bayonet-part", root)));
  const make = (params?: AutoMovieArchetypeStageBayonet.IPartParams): IAutoMoviePartUse =>
    A.use(AutoMovieArchetypeStageBayonet.part(params));
  try {
    requireArchetypeFixture(session.add(A.model("bayonet-part", make())));
    assert.equal(changes(make()), false);
    for (const next of [
      () => make({ bladeLength: 0.5, kg: 0.42 }),
      () => make({ fit: { spec: "musket-muzzle", radius: 0.0115, clearance: [0, 0.001] } }),
    ]) {
      assert.equal(changes(next()), true);
      assert.equal(changes(next()), false);
    }
  } finally {
    session.close();
  }
});
