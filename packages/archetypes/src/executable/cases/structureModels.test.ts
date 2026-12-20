import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { readArchetypeDirection } from "./internal/readArchetypeDirection";
import { spanArchetypeParts } from "./internal/spanArchetypeParts";

type Model = Parameters<typeof spanArchetypeParts>[0];

const near = (
  actual: number,
  expected: number,
  label: string,
  within: number = 1e-9,
): void =>
  assert.ok(
    Math.abs(actual - expected) <= within,
    `${label}: ${actual} is not ${expected}`,
  );

const span = (
  model: Model,
  along: "x" | "y" | "z",
  parts: readonly string[] | null = null,
): readonly [number, number] =>
  spanArchetypeParts(model, parts, readArchetypeDirection(model, along));

const size = (
  model: Model,
  along: "x" | "y" | "z",
  parts: readonly string[] | null = null,
): number => {
  const [low, high] = span(model, along, parts);
  return high - low;
};

describe("a deck", (): void => {
  const deck = requireArchetypeFixture(
    AutoMovieArchetypeDeck.create({ length: 4, beam: 1.4 }),
  );

  test("states a walking surface between its stanchions and a toprail at 1 m", (): void => {
    const surface = deck.affordance("deck");
    near(surface.width!, 1.4 - 2 * 0.06, "width");
    near(surface.depth!, 4, "depth");
    near(span(deck, "x", ["stanchion-left-0"])[0], 0.64, "left inner face", 1e-12);
    near(
      span(deck, "x", ["stanchion-right-0"])[1],
      -0.64,
      "right inner face",
      1e-12,
    );
    const rail = deck.affordance("leftRail");
    near(rail.frame.translation.y + rail.aperture! / 2, 1, "toprail top");
    const opening: number = 1 - 0.034 - span(deck, "y", ["rail-left-2"])[1];
    assert.ok(opening > 0 && opening <= 0.38, `opening ${opening}`);
  });

  test("refuses no length and a beam no wider than its two stanchions, each by its name", (): void => {
    for (const [params, name] of [
      [{ length: 0, beam: 1.4 }, "length"],
      [{ length: 4, beam: 0.12 }, "beam"],
    ] as const) {
      const result = AutoMovieArchetypeDeck.create(params);
      assert.ok(!result.success, `${name} admitted`);
      assert.deepEqual(
        [...new Set(result.errors.map(({ path }) => path))],
        [name],
      );
    }
    assert.ok(
      requireArchetypeFixture(
        AutoMovieArchetypeDeck.create({ length: 4, beam: 0.13 }),
      ).affordance("deck").width! > 0,
    );
  });
});

describe("a pram", (): void => {
  test("sets its wheels at the drawn width and its bar and bed 10 cm inside", (): void => {
    for (const seed of [1, 5]) {
      const pram = requireArchetypeFixture(
        AutoMovieArchetypePram.create({}, seed),
      );
      const width: number = pram.dimensions.width!;
      for (const [part, side] of [
        ["frontLeftWheel", 1],
        ["backRightWheel", -1],
      ] as const) {
        const [low, high] = span(pram, "x", [part]);
        near((low + high) / 2, (side * width) / 2, `${seed} ${part}`);
      }
      near(pram.affordance("handle").length!, width - 0.1, `${seed} bar`);
      near(pram.affordance("bassinet").width!, width - 0.1, `${seed} bed`);
    }
  });
});

describe("a spacecraft", (): void => {
  const location = {
    file: "src/executable/cases/structureModels.test.ts",
    line: 102,
    column: 20,
  } as const;
  const publication = requireArchetypeFixture(
    compiler.model.compile(
      AutoMovieArchetypeSpacecraft.create(
        {
          location,
          length: 8,
          width: 4,
          cabinHeight: 2.75,
          hatchWidth: 1.4,
          hatchHeight: 2.1,
          walkwayLength: 3,
        },
        18,
      ),
    ),
  );
  const { model: craft } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: craft.model.affordances.map(({ id }) => id),
    }),
  );
  const site = (id: AutoMovieArchetypeSpacecraft.Affordance) =>
    craft.model.affordances.find((contact) => contact.id === id)!;

  test("hinges a hatch over its rear opening and floors the cabin to the nose's shoulder", (): void => {
    const opening = site("boardingOpening");
    near(opening.width!, 1.4, "opening width");
    near(opening.height!, 2.1, "opening height");
    const hatch = site("boardingHatch");
    near(hatch.frame.translation.z, -4, "hatch station");
    near(hatch.frame.translation.y, 1.05, "hatch height");
    assert.equal(hatch.travel, 90);
    assert.equal(site("boardingHandle").rides, "boardingHatch");
    const floor = site("cabinFloor");
    near(floor.depth!, 0.7 * 8, "floor depth");
    near(floor.frame.translation.z, -0.15 * 8, "floor station");
    near(floor.width!, 1.4, "floor width");
    near(site("boardingWalkway").depth!, 3, "walkway");
    near(archetypeExtent(reader, "z", ["walkway"]).high, -4, "walkway end");
    near(archetypeExtent(reader, "x", ["rear-port"]).low, 0.7, "port jamb");
    near(archetypeExtent(reader, "x", ["rear-starboard"]).high, -0.7, "starboard jamb");
    near(archetypeExtent(reader, "y", ["rear-lintel"]).low, 2.1, "lintel");
  });

  test("tapers to a narrower windscreen around a hollow cabin", (): void => {
    const port = archetypeExtent(reader, "x", ["cabin-port"]);
    near(port.high, 2, "half width", 0.001);
    assert.ok(archetypeExtent(reader, "x", ["windscreen"]).high < port.high - 0.5, "taper");
    near(archetypeExtent(reader, "z", ["windscreen"]).high, 4, "nose", 0.001);
    near(archetypeExtent(reader, "y", ["cabin-roof"]).low, 2.75, "headroom", 0.001);
    assert.ok(port.low > 1.7, "hollow to port");
    assert.ok(archetypeExtent(reader, "x", ["cabin-starboard"]).high < -1.7, "to starboard");
  });

  test("swings the hatch and its grip clear and leaves the walkway and handrails", (): void => {
    const openState = { boardingHatch: [90] } as const;
    const open = requireArchetypeFixture(
      reader.read({ type: "pose", state: openState }),
    );
    const openSite = (id: AutoMovieArchetypeSpacecraft.Affordance) =>
      open.affordances.find((contact) => contact.id === id)!;
    near(archetypeExtent(reader, "x", ["hatch-leaf"]).size, 1.4, "shut leaf", 0.001);
    near(archetypeExtent(reader, "x", ["hatch-leaf"], openState).high, -0.7, "open width", 0.001);
    near(archetypeExtent(reader, "z", ["hatch-leaf"], openState).low, -5.4, "open reach", 0.001);
    const pivot = site("boardingHatch").frame.translation;
    const shut = site("boardingHandle").frame.translation;
    const moved = openSite("boardingHandle").frame.translation;
    near(moved.x, pivot.x - (pivot.z - shut.z), "grip x", 0.001);
    near(moved.y, shut.y, "grip y", 0.001);
    near(moved.z, pivot.z - (shut.x - pivot.x), "grip z", 0.001);
    near(archetypeExtent(reader, "z", ["walkway"], openState).high, -4, "walkway", 0.001);
    const wall: number = archetypeExtent(reader, "x", ["cabin-starboard"]).high;
    for (const id of ["aftHandrail", "forwardHandrail"] as const) {
      const rail = site(id);
      assert.equal(rail.kind, "bar", id);
      assert.equal(rail.rides, undefined, id);
      assert.deepEqual(openSite(id).frame, rail.frame, id);
      near(rail.length!, archetypeExtent(reader, "z", [id]).size, `${id} length`, 0.001);
      assert.ok(archetypeExtent(reader, "x", [id]).low - wall > 0.08, `${id} clearance`);
    }
  });

  test("replays a seed, varies with another and refuses a hatch too narrow", (): void => {
    const build = (seed: number) =>
      requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeSpacecraft.create({ location }, seed)),
      ).model;
    assert.deepEqual(build(1010).dimensions, build(1010).dimensions);
    assert.notDeepEqual(build(1010).dimensions, build(1011).dimensions);
    const refused = compiler.model.compile(
      AutoMovieArchetypeSpacecraft.create({ location, hatchWidth: 0.4 }, 19),
    );
    assert.ok(!refused.success, "admitted");
    assert.ok(
      refused.errors.some(({ segments }) => segments.includes("hatchWidth")),
    );
  });
});

describe("a campground fire ring", (): void => {
  const INCH: number = AutoMovieArchetypeUnits.INCH;

  // Belson Outdoors' FR-30-GNG.
  test("is its one published size for any seed", (): void => {
    for (const seed of [0, 1, 199]) {
      const ring = requireArchetypeFixture(
        AutoMovieArchetypeFireRing.create({ kind: "campground" }, seed),
      );
      // A plate's middle faces +Z, so the ring spans its diameter along Z.
      near(size(ring, "z"), 30 * INCH, "diameter");
      near(span(ring, "y")[0], 0, "ground");
      near(span(ring, "y")[1], 8 * INCH, "height");
      near(ring.dimensions.wall!, (3 / 16) * INCH, "wall");
      const rim = ring.affordance("rim").frame.translation;
      assert.ok(
        rim.z > 15 * INCH - ring.dimensions.wall! && rim.z < 15 * INCH,
        `rim ${rim.z} off the wall`,
      );
      const fire = ring.affordance("fire").frame.translation;
      near(Math.hypot(fire.x, fire.y, fire.z), 0, "fire at the centre");
      near(ring.body.mass, 42 * AutoMovieArchetypeUnits.POUND, "mass");
    }
  });
});

describe("a relief family tent", (): void => {
  // UNHCR's Family Tent eco-design.
  test("keeps the published frame, walls, ridge, weight and doors", (): void => {
    for (let seed: number = 0; seed < 50; ++seed) {
      const tent = requireArchetypeFixture(
        AutoMovieArchetypeTent.create({ kind: "reliefFamily" }, seed),
      );
      near(size(tent, "x", ["walls"]), 4, "frame width", 1e-6);
      near(size(tent, "z", ["walls"]), 4, "frame length", 1e-6);
      const wall: number = size(tent, "y", ["walls"]);
      assert.ok(wall >= 1.25 - 1e-9 && wall <= 1.4 + 1e-9, `wall ${wall}`);
      near(size(tent, "z"), 6.6, "vestibule to vestibule", 1e-6);
      assert.ok(tent.body.mass >= 49 && tent.body.mass <= 53, "mass");
      near(span(tent, "y")[0], 0, "ground");
      near(span(tent, "y")[1], 2.2, "ridge", 4 * AutoMovieArchetypeTent.SLAB);
      for (const [id, z, width, height] of [
        ["frontDoor", 3.3, 1.3, 1.4],
        ["backDoor", -3.3, 1.3, 1.4],
        ["frontInnerDoor", 2, 1, 1.75],
        ["backInnerDoor", -2, 1, 1.75],
      ] as const) {
        const door = tent.affordance(id);
        near(door.frame.translation.z, z, `${id} station`);
        near(door.frame.translation.y, 0, `${id} sill`);
        near(door.width!, width, `${id} width`);
        near(door.height!, height, `${id} height`);
      }
    }
  });
});
