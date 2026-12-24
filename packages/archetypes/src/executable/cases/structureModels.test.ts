import type { IAutoMovieModelDeclaration } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/seeded-parameters/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../models/core/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeFireRing } from "../../models/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeTent } from "../../models/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeSpacecraft } from "../../models/vehicles/air/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypePram } from "../../models/vehicles/land/AutoMovieArchetypePram";
import { AutoMovieArchetypeDeck } from "../../models/vehicles/water/AutoMovieArchetypeDeck";
import { archetypeFamilyCompiler as compiler } from "./internal/archetypeFamilyCompiler";
import { PRAM_INPUTS } from "./internal/PRAM_INPUTS";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";

const location = {
  file: "src/executable/cases/structureModels.test.ts",
  line: 16,
  column: 18,
} as const;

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

function build(declaration: IAutoMovieModelDeclaration) {
  const publication = requireArchetypeFixture(compiler.model.compile(declaration));
  const { model } = publication;
  const reader = requireArchetypeFixture(
    compiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

describe("a deck", (): void => {
  const built = build(
    AutoMovieArchetypeDeck.create({ location, length: 4, beam: 1.4, plate: 0.02 }),
  );
  const { model: deck, reader } = built;
  const site = (id: AutoMovieArchetypeDeck.Affordance) =>
    deck.affordances.find((contact) => contact.id === id)!;

  test("states a walking surface between its stanchions and a toprail at 1 m", (): void => {
    const surface = site("deck");
    near(surface.width!, 1.4 - 2 * 0.06, "width");
    near(surface.depth!, 4, "depth");
    near(archetypeExtent(reader, "x", ["stanchion-left-0"]).low, 0.64, "left inner face", 1e-12);
    near(archetypeExtent(reader, "x", ["stanchion-right-0"]).high, -0.64, "right inner face", 1e-12);
    const rail = site("leftRail");
    near(rail.frame.translation.y + rail.aperture! / 2, 1, "toprail top");
    const opening: number = 1 - 0.034 - archetypeExtent(reader, "y", ["rail-left-2"]).high;
    assert.ok(opening > 0 && opening <= 0.38, `opening ${opening}`);
  });

  test("reports no length and a beam no wider than its two stanchions, each by its name", (): void => {
    for (const [params, name] of [
      [{ location, length: 0, beam: 1.4, plate: 0.02 }, "length"],
      [{ location, length: 4, beam: 0.12, plate: 0.02 }, "beam"],
    ] as const) {
      const result = compiler.model.compile(AutoMovieArchetypeDeck.create(params));
      const faults = requireDrawnFaults(result, `${name}`);
      assert.ok(
        faults.some(({ segments }) => segments.includes(name)),
        `finding names ${name}`,
      );
    }
    const narrow = build(
      AutoMovieArchetypeDeck.create({ location, length: 4, beam: 0.13, plate: 0.02 }),
    );
    assert.ok(
      narrow.model.affordances.find(({ id }) => id === "deck")!.width! > 0,
    );
  });
});

describe("a pram", (): void => {
  test("keeps its wheels inside the drawn width and its bar and bed 10 cm inside that", (): void => {
    for (const seed of [1, 5]) {
      const { model: pram, reader } = build(
        AutoMovieArchetypePram.create({ location, ...PRAM_INPUTS }, seed),
      );
      const width: number = pram.dimensions.width!;
      for (const [part, side] of [
        ["frontLeftWheel", 1],
        ["backRightWheel", -1],
      ] as const) {
        const extent = archetypeExtent(reader, "x", [part]);
        near(side > 0 ? extent.high : extent.low, (side * width) / 2, `${seed} ${part}`);
      }
      near(
        pram.affordances.find(({ id }) => id === "handle")!.length!,
        width - 0.1,
        `${seed} bar`,
      );
      near(
        pram.affordances.find(({ id }) => id === "bassinet")!.width!,
        width - 0.1,
        `${seed} bed`,
      );
    }
  });
});

describe("a spacecraft", (): void => {
  const { model: craft, reader } = build(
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
  );
  const site = (id: AutoMovieArchetypeSpacecraft.Affordance) =>
    craft.affordances.find((contact) => contact.id === id)!;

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

  test("replays a seed, varies with another and reports a hatch too narrow", (): void => {
    const compileSeed = (seed: number) =>
      requireArchetypeFixture(
        compiler.model.compile(AutoMovieArchetypeSpacecraft.create({ location }, seed)),
      ).model;
    assert.deepEqual(compileSeed(1010).dimensions, compileSeed(1010).dimensions);
    assert.notDeepEqual(compileSeed(1010).dimensions, compileSeed(1011).dimensions);
    const faulty = compiler.model.compile(
      AutoMovieArchetypeSpacecraft.create({ location, hatchWidth: 0.4 }, 19),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(
      faults.some(({ segments }) => segments.includes("hatchWidth")),
    );
  });
});

describe("a campground fire ring", (): void => {
  const INCH: number = AutoMovieArchetypeUnits.INCH;

  // Belson Outdoors' FR-30-GNG.
  test("is its one published size for any seed", (): void => {
    for (const seed of [0, 1, 199]) {
      const { model: ring, reader } = build(
        AutoMovieArchetypeFireRing.create({ location, kind: "campground" }, seed),
      );
      near(archetypeExtent(reader, "z").size, 30 * INCH, "diameter");
      near(archetypeExtent(reader, "y").low, 0, "ground");
      near(archetypeExtent(reader, "y").high, 8 * INCH, "height");
      near(ring.dimensions.wall!, (3 / 16) * INCH, "wall");
      const rim = ring.affordances.find(({ id }) => id === "rim")!.frame.translation;
      assert.ok(
        rim.z > 15 * INCH - ring.dimensions.wall! && rim.z < 15 * INCH,
        `rim ${rim.z} off the wall`,
      );
      const fire = ring.affordances.find(({ id }) => id === "fire")!.frame.translation;
      near(Math.hypot(fire.x, fire.y, fire.z), 0, "fire at the centre");
      near(ring.properties!.mass, 42 * AutoMovieArchetypeUnits.POUND, "mass");
    }
  });
});

describe("a relief family tent", (): void => {
  // UNHCR's Family Tent, whose sizes all hold within 3 %.
  test("keeps the published frame, walls, ridge, weight and doors", (): void => {
    for (let seed: number = 0; seed < 50; ++seed) {
      const { model: tent, reader } = build(
        AutoMovieArchetypeTent.create({ location, kind: "reliefFamily" }, seed),
      );
      const size = tent.dimensions;
      for (const [name, published] of [
        ["width", 4],
        ["ridge", 4],
        ["centre", 2.2],
        ["wall", 1.25],
        ["base", 6.6],
        ["endWidth", 1.4],
        ["door", 1.4],
        ["doorWidth", 1.3],
        ["cabinWidth", 3.8],
        ["cabinLength", 3.95],
        ["cabinCentre", 2.1],
        ["cabinWall", 1.15],
        ["innerWidth", 1],
        ["innerHeight", 1.75],
      ] as const)
        near(size[name]!, published, `${seed} ${name}`, 0.03 * published + 1e-9);
      const walls: string[] = ["wallLeft", "wallRight"];
      near(archetypeExtent(reader, "x", walls).size, size.width!, "frame width", 1e-6);
      near(archetypeExtent(reader, "z", walls).size, size.ridge!, "frame length", 1e-6);
      near(archetypeExtent(reader, "y", walls).size, size.wall!, "side wall", 1e-6);
      near(archetypeExtent(reader, "z").size, size.base!, "vestibule to vestibule", 1e-6);
      assert.ok(tent.properties!.mass >= 49 && tent.properties!.mass <= 53, "mass");
      near(archetypeExtent(reader, "y").low, 0, "ground");
      near(archetypeExtent(reader, "y").high, size.centre! + size.canvas!, "ridge", 1e-6);
      for (const [id, z, width, height] of [
        ["frontDoor", size.base! / 2, size.doorWidth!, size.door!],
        ["backDoor", -size.base! / 2, size.doorWidth!, size.door!],
        ["frontInnerDoor", size.cabinLength! / 2, size.innerWidth!, size.innerHeight!],
        ["backInnerDoor", -size.cabinLength! / 2, size.innerWidth!, size.innerHeight!],
      ] as const) {
        const door = tent.affordances.find((contact) => contact.id === id)!;
        near(door.frame.translation.z, z, `${id} station`);
        near(door.frame.translation.y, 0, `${id} sill`);
        near(door.width!, width, `${id} width`);
        near(door.height!, height, `${id} height`);
      }
    }
  });

  test("is hollow, with both ends open at their doors", (): void => {
    const { model: tent, reader } = build(
      AutoMovieArchetypeTent.create({ location, kind: "reliefFamily" }, 1),
    );
    const size = tent.dimensions;
    for (const end of ["Front", "Back"]) {
      near(archetypeExtent(reader, "x", [`jamb${end}Left`]).low, size.doorWidth! / 2, `${end} left jamb`, 1e-6);
      near(archetypeExtent(reader, "x", [`jamb${end}Right`]).high, -size.doorWidth! / 2, `${end} right jamb`, 1e-6);
      near(archetypeExtent(reader, "y", [`hip${end}`]).low, size.door!, `${end} lintel`, 1e-6);
      assert.ok(
        archetypeExtent(reader, "z", [`innerEnd${end}`]).size <= size.canvas! + 1e-6,
        `${end} inner end is one sheet`,
      );
    }
    assert.ok(
      archetypeExtent(reader, "x", ["innerWallLeft"]).low >
        size.cabinWidth! / 2 - 2 * size.canvas!,
      "inner tent is hollow to the left",
    );
    assert.ok(
      archetypeExtent(reader, "x", ["innerWallRight"]).high <
        -size.cabinWidth! / 2 + 2 * size.canvas!,
      "inner tent is hollow to the right",
    );
    assert.ok(
      archetypeExtent(reader, "y", ["groundsheet"]).high < 0.002,
      "a floor to step on, not a block",
    );
  });

  test("reports an inner tent wider than the outer one", (): void => {
    const faulty = compiler.model.compile(
      AutoMovieArchetypeTent.create(
        { location, kind: "reliefFamily", width: 0.97 * 4, cabinWidth: 1.03 * 3.8 },
        1,
      ),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(
      faults.some(({ reason }) => reason.includes("between the outer tent's side walls")),
    );
  });
});
