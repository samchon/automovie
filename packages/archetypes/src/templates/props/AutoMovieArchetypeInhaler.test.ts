import assert from "node:assert/strict";
import { test } from "vitest";

import { archetypeFamilyCompiler } from "../../executable/cases/internal/archetypeFamilyCompiler";
import { archetypeExtent } from "../../internal/test/archetypes/archetypeExtent";
import { assertArchetypeFault } from "../../internal/test/archetypes/assertArchetypeFault";
import { assertNear } from "../../internal/test/archetypes/assertNear";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { readPart } from "../../internal/test/archetypes/readPart";
import { refusePart } from "../../internal/test/archetypes/refusePart";
import { requireArchetypeFixture } from "../../internal/test/archetypes/requireArchetypeFixture";
import { nameInput } from "../../internal/test/part-changes/nameInput";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../primitives/assembly/AutoMovieArchetypePart";
import * as equipment from "../../models/props/equipment/AutoMovieArchetypeInhaler";
import { AutoMovieArchetypeInhaler } from "./AutoMovieArchetypeInhaler";

test("stands an inhaler on its foot at its reference size and mass with a working canister slider", () => {
  const part = AutoMovieArchetypeInhaler.part();
  assertObjectPart(part, {
    kg: AutoMovieArchetypeInhaler.REFERENCE.mass,
    size: [AutoMovieArchetypeInhaler.REFERENCE.width, AutoMovieArchetypeInhaler.REFERENCE.height, AutoMovieArchetypeInhaler.REFERENCE.reach],
    tolerance: 2e-3,
  });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["canister", "grip", "mouthpiece", "rest"]);
});

test("slides the canister downward by travel and aims the mouthpiece along +Z", () =>
  readObjects({ inhaler: AutoMovieArchetypeInhaler.part() }, ({ site }) => {
    const rest = site("inhaler", "canister").at;
    const pressed = site("inhaler", "canister", { canister: AutoMovieArchetypeInhaler.REFERENCE.travel }).at;
    assertTriple(rest, [0, AutoMovieArchetypeInhaler.REFERENCE.height, 0], "canister rest");
    assertTriple(
      pressed,
      [0, AutoMovieArchetypeInhaler.REFERENCE.height - AutoMovieArchetypeInhaler.REFERENCE.travel, 0],
      "canister pressed",
    );
    assertTriple(site("inhaler", "mouthpiece").out, [0, 0, 1], "mouthpiece out");
    assertTriple(site("inhaler", "rest").out, [0, -1, 0], "rest out");
  }));

test("fits the inhaler sleeve, lips, stroke, mass and colours to a measured canister", () => {
  const colors = { sleeve: "#195b73", canister: "#c0b0a0" };
  const sizes = {
    height: 0.1, width: 0.04, reach: 0.064, travel: 0.006,
    build: { sleeve: 0.75, wall: 0.06, canister: 0.8, mouthpiece: { wide: 0.7, above: 0.12 } },
    colors,
  };
  const part = AutoMovieArchetypeInhaler.part({ ...sizes, kg: 0.046 });
  for (const source of [
    equipment.AutoMovieArchetypeInhaler.create({ ...sizes, mass: 0.046 }),
    AutoMovieArchetypePart.model("dose", AutoMovieArchetypePart.use(part)),
    AutoMovieArchetypePart.model("named", nameInput((reach) => AutoMovieArchetypeInhaler.part({ ...sizes, reach, kg: 0.046 }), "m", 0.064)),
  ]) {
    const publication = requireArchetypeFixture(archetypeFamilyCompiler.model.compile(source));
    const scene = requireArchetypeFixture(archetypeFamilyCompiler.model.product(publication, { type: "scene" }));
    assert.deepEqual(new Set(scene.materials.map(({ baseColor }) => baseColor.hex)), new Set(Object.values(colors)));
    const paint = new Map(scene.materials.map(({ id, baseColor }) => [id, baseColor.hex]));
    for (const member of ["foot", "sleeve", "mouthpiece", "canister"]) {
      const pieces = scene.parts.filter(({ id }) => id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const { id, material } of pieces) {
        assert.ok(material !== null, id);
        assert.equal(paint.get(material), member === "canister" ? colors.canister : colors.sleeve, id);
      }
    }
    assertNear(publication.model.properties!.mass, 0.046, "weighed inhaler");
    const reader = requireArchetypeFixture(archetypeFamilyCompiler.model.prepare(publication, {
      tables: ["site", "extent"], sites: ["grip", "mouthpiece"],
    }));
    const ids = (name: string) =>
      publication.model.parts.filter(({ id }) => id.includes(name)).map(({ id }) => id);
    const canister = ids("canister");
    const sleeve = ids("sleeve");
    const foot = ids("foot");
    assert.ok(canister.length && sleeve.length && foot.length);
    assertNear(archetypeExtent(reader, "y", foot).high, 0.0024, "foot top");
    for (const [travel, low, high] of [
      [0, 0.0084, 0.1], [0.003, 0.0054, 0.097], [0.006, 0.0024, 0.094], [0, 0.0084, 0.1],
    ] as const) {
      const state = { canister: [travel] };
      const piston = archetypeExtent(reader, "y", canister, state);
      assertNear(piston.low, low, "canister base");
      assertNear(piston.high, high, "canister top");
      assertNear(archetypeExtent(reader, "y", sleeve, state).high, 0.075, "fixed sleeve");
    }
    const placement = {
      translation: { x: 0, y: 0, z: 0 }, rotation: { x: 0, y: 0, z: 0, w: 1 }, scale: { x: 1, y: 1, z: 1 },
    };
    for (const [id, y, z] of [["grip", 0.0387, 0], ["mouthpiece", 0.0188, 0.044]] as const) {
      const site = requireArchetypeFixture(reader.read({ type: "site", id, state: {}, placement }));
      assertTriple([site.frame.translation.x, site.frame.translation.y, site.frame.translation.z], [0, y, z], id);
    }
  }
  readObjects({ part }, ({ site }) => {
    assertTriple(site("part", "canister", { canister: 0.003 }).at, [0, 0.097, 0], "half pressed");
    assertTriple(site("part", "canister", { canister: 0.006 }).at, [0, 0.094, 0], "pressed");
    assertTriple(site("part", "canister").at, [0, 0.1, 0], "returned");
  });
  readPart(part, (reader) => reader.refuses({ canister: 0.0061 }));
});

test("rejects an inhaler whose lips or canister do not clear the sleeve", () => {
  for (const [input, reason] of [
    [{ width: 0.04, reach: 0.035 }, /mouthpiece begins at the canister/],
    [{ height: 0.1, travel: 0.03 }, /pressed canister still stands out/],
  ] as const) {
    assertArchetypeFault(equipment.AutoMovieArchetypeInhaler.create({ ...input, mass: 0.041 }), reason);
    refusePart(AutoMovieArchetypeInhaler.part(input), reason);
  }
  refusePart(nameInput((travel) => AutoMovieArchetypeInhaler.part({ height: 0.1, travel }), "m", 0.03), /pressed canister/);
});
