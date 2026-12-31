import { DECK_GUARD } from "../../internal/vehicle-structures/DECK_GUARD";
import type { IAutoMoviePart, IAutoMoviePartModel } from "@automovie/interface";
import assert from "node:assert/strict";
import { describe, test } from "vitest";

import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { AutoMovieArchetypeUnits } from "../../primitives/physics/AutoMovieArchetypeUnits";
import { AutoMovieArchetypeFireRing } from "../../templates/nature/AutoMovieArchetypeFireRing";
import { AutoMovieArchetypeTent } from "../../templates/nature/AutoMovieArchetypeTent";
import { AutoMovieArchetypeSpacecraft } from "../../templates/vehicles/AutoMovieArchetypeSpacecraft";
import { AutoMovieArchetypePram } from "../../templates/vehicles/AutoMovieArchetypePram";
import { AutoMovieArchetypeDeck } from "../../templates/vehicles/AutoMovieArchetypeDeck";
import { archetypeFamilyCompiler } from "./internal/archetypeFamilyCompiler";
import { PRAM_INPUTS } from "./internal/PRAM_INPUTS";
import { requireDrawnFaults } from "./internal/requireDrawnFaults";
import { asCase } from "./internal/asCase";
import { asPartCase } from "./internal/asPartCase";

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

function build(declaration: IAutoMoviePart | IAutoMoviePartModel) {
  const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(asCase(declaration)));
  const { model } = publication;
  const reader = requireArchetypeFixture(
    archetypeFamilyCompiler.model.prepare(publication, {
      tables: ["extent", "pose"],
      sites: model.affordances.map(({ id }) => id),
    }),
  );
  return { publication, model, reader };
}

describe("a deck", (): void => {
  const built = build(
    AutoMovieArchetypeDeck.part({ length: 4, beam: 1.4, plate: 0.02 }),
  );
  const { model: deck, reader } = built;
  const site = (id: AutoMovieArchetypeDeck.Affordance) =>
    deck.affordances.find((contact) => contact.id === id)!;

  test("states a walking surface between its stanchions and a toprail at 1 m", (): void => {
    const surface = site("top");
    near(surface.width!, 1.4 - 2 * DECK_GUARD.breadth, "width");
    near(surface.depth!, 4, "depth");
    near(archetypeExtent(reader, "x", ["stanchion-left-0"]).low, 0.64, "left inner face", 1e-12);
    near(archetypeExtent(reader, "x", ["stanchion-right-0"]).high, -0.64, "right inner face", 1e-12);
    const rail = site("leftRail");
    near(rail.frame.translation.y + rail.aperture! / 2, 1, "toprail top");
    const opening: number = 1 - DECK_GUARD.toprail - archetypeExtent(reader, "y", ["rail-left-2"]).high;
    assert.ok(opening > 0 && opening <= DECK_GUARD.opening, `opening ${opening}`);
  });

  test("reports no length and a beam no wider than its two stanchions, each by its name", (): void => {
    for (const [params, name] of [
      [{ length: 0, beam: 1.4, plate: 0.02 }, "length"],
      [{ length: 4, beam: 0.12, plate: 0.02 }, "beam"],
    ] as const) {
      const result = archetypeFamilyCompiler.model.compile(asPartCase("case", AutoMovieArchetypeDeck.part(params)));
      const faults = requireDrawnFaults(result, `${name}`);
      assert.ok(
        faults.some(({ segments }) => segments.includes(name)),
        `finding names ${name}`,
      );
    }
    const narrow = build(
      AutoMovieArchetypeDeck.part({ length: 4, beam: 0.13, plate: 0.02 }),
    );
    assert.ok(
      narrow.model.affordances.find(({ id }) => id === "top")!.width! > 0,
    );
  });
});

describe("a pram", (): void => {
  test("keeps its wheels inside the drawn width and its bar and bed 10 cm inside that", (): void => {
    const { model: pram, reader } = build(asPartCase("case", AutoMovieArchetypePram.part({ ...PRAM_INPUTS }), { seed: 1 }));
    const width: number = pram.dimensions.width!;
    near(archetypeExtent(reader, "x", ["frontLeftWheel"]).high, width / 2, "left wheel");
    near(archetypeExtent(reader, "x", ["backRightWheel"]).low, -width / 2, "right wheel");
    near(pram.affordances.find(({ id }) => id === "grip")!.length!, width - 0.1, "bar");
    near(pram.affordances.find(({ id }) => id === "bassinet")!.width!, width - 0.1, "bed");
  });
});

describe("a spacecraft", (): void => {
  const { model: craft, reader } = build(
    asPartCase("case", AutoMovieArchetypeSpacecraft.part(
      {
        length: 8,
        width: 4,
        cabinHeight: 2.75,
        hatchWidth: 1.4,
        hatchHeight: 2.1,
        walkwayLength: 3,
      }), { seed: 18 }),
  );
  const site = (id: AutoMovieArchetypeSpacecraft.Affordance) =>
    craft.affordances.find((contact) => contact.id === id)!;

  test("hinges a hatch over its rear opening and floors the cabin to the nose's shoulder", (): void => {
    const opening = site("boardingMouth");
    near(opening.width!, 1.4, "opening width");
    near(opening.height!, 2.1, "opening height");
    const hatch = site("boardingHatch");
    near(hatch.frame.translation.z, -4, "hatch station");
    near(hatch.frame.translation.y, 1.05, "hatch height");
    assert.equal(hatch.travel, 90);
    assert.equal(site("boardingGrip").rides, "boardingHatch");
    const floor = site("cabinTop");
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
    const shut = site("boardingGrip").frame.translation;
    const moved = openSite("boardingGrip").frame.translation;
    near(moved.x, pivot.x - (pivot.z - shut.z), "grip x", 0.001);
    near(moved.y, shut.y, "grip y", 0.001);
    near(moved.z, pivot.z - (shut.x - pivot.x), "grip z", 0.001);
    near(archetypeExtent(reader, "z", ["walkway"], openState).high, -4, "walkway", 0.001);
    const wall: number = archetypeExtent(reader, "x", ["cabin-starboard"]).high;
    for (const id of ["aftHandrail", "forwardHandrail"] as const) {
      const rail = site(id);
      assert.equal(rail.rides, undefined, id);
      assert.deepEqual(openSite(id).frame, rail.frame, id);
      near(rail.length!, archetypeExtent(reader, "z", [id]).size, `${id} length`, 0.001);
      assert.ok(archetypeExtent(reader, "x", [id]).low - wall > 0.08, `${id} clearance`);
    }
  });

  test("reports a hatch too narrow", (): void => {
    const faulty = archetypeFamilyCompiler.model.compile(
      asPartCase("case", AutoMovieArchetypeSpacecraft.part({ hatchWidth: 0.4 }), { seed: 19 }),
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
  test("has its published size", (): void => {
    const { model: ring, reader } = build(asPartCase("case", AutoMovieArchetypeFireRing.part({ kind: "campground" }), { seed: 0 }));
    near(archetypeExtent(reader, "z").size, 30 * INCH, "diameter");
    near(archetypeExtent(reader, "y").low, 0, "ground");
    near(archetypeExtent(reader, "y").high, 8 * INCH, "height");
    const rim: number = ring.affordances.find(({ id }) => id === "edge")!.frame.translation.z;
    assert.ok(rim > (15 - 3 / 16) * INCH && rim < 15 * INCH, `rim ${rim} off the wall`);
    const fire = ring.affordances.find(({ id }) => id === "fire")!.frame.translation;
    near(Math.hypot(fire.x, fire.y, fire.z), 0, "fire at the centre");
    near(ring.properties!.mass, 42 * AutoMovieArchetypeUnits.POUND, "mass");
  });
});

describe("a relief family tent", (): void => {
  // UNHCR's Family Tent.
  test("keeps the published frame, walls, ridge and doors", (): void => {
    const { model: tent, reader } = build(
      asPartCase("case", AutoMovieArchetypeTent.part({
        kind: "reliefFamily", width: 4, ridge: 4, centre: 2.2, wall: 1.25, base: 6.6,
        door: 1.4, doorWidth: 1.3, cabinLength: 3.95, innerWidth: 1, innerHeight: 1.75,
      }), { seed: 0 }),
    );
    const walls: string[] = ["wallLeft", "wallRight"];
    near(archetypeExtent(reader, "x", walls).size, 4, "frame width", 1e-6);
    near(archetypeExtent(reader, "z", walls).size, 4, "frame length", 1e-6);
    near(archetypeExtent(reader, "y", walls).size, 1.25, "side wall", 1e-6);
    near(archetypeExtent(reader, "z").size, 6.6, "vestibule to vestibule", 1e-6);
    near(archetypeExtent(reader, "y").low, 0, "ground");
    near(archetypeExtent(reader, "y").high, 2.2 + tent.dimensions.canvas!, "ridge", 1e-6);
    for (const [id, z, width, height] of [
      ["frontDoor", 3.3, 1.3, 1.4],
      ["backDoor", -3.3, 1.3, 1.4],
      ["frontInnerDoor", 1.975, 1, 1.75],
      ["backInnerDoor", -1.975, 1, 1.75],
    ] as const) {
      const door = tent.affordances.find((contact) => contact.id === id)!;
      near(door.frame.translation.z, z, `${id} station`);
      near(door.frame.translation.y, 0, `${id} sill`);
      near(door.width!, width, `${id} width`);
      near(door.height!, height, `${id} height`);
    }
  });

  test("is hollow, with both ends open at their doors", (): void => {
    const { model: tent, reader } = build(
      asPartCase("case", AutoMovieArchetypeTent.part({ kind: "reliefFamily" }), { seed: 1 }),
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
    const faulty = archetypeFamilyCompiler.model.compile(
      asPartCase("case", AutoMovieArchetypeTent.part(
        { kind: "reliefFamily", width: 0.97 * 4, cabinWidth: 1.03 * 3.8 }), { seed: 1 }),
    );
    const faults = requireDrawnFaults(faulty);
    assert.ok(
      faults.some(({ reason }) => reason.includes("between the outer tent's side walls")),
    );
  });
});
