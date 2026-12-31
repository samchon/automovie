import assert from "node:assert/strict";
import { test } from "vitest";

import { assertNear } from "../../../internal/test/archetypes/assertNear";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { partYields } from "../../../internal/test/parts/partYields";
import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeCloth } from "./AutoMovieArchetypeCloth";

const { towel, sheet, flag } = AutoMovieArchetypeCloth.REFERENCE;

test.each([
  ["towel", towel],
  ["sheet", sheet],
] as const)("lays the %s flat at its reference size and mass", (model, ref) =>
  assertObjectPart(AutoMovieArchetypeCloth.part({ model }), {
    kg: ref.width * ref.length * ref.arealMass,
    size: [ref.width, ref.thickness, ref.length],
  }),
);

test("stands the flag on its staff with grip below the hoist", () => {
  const part = AutoMovieArchetypeCloth.part({ model: "flag" });
  const expectedKg: number = flag.staffMass + flag.width * flag.length * flag.arealMass;
  assertObjectPart(part, {
    kg: expectedKg,
    size: [undefined, flag.staffLength, undefined],
  });
  readObjects({ flag: part }, ({ site }) => {
    const clear: number = flag.staffLength - flag.width;
    assertTriple(site("flag", "grip").at, [0, 0.5 * clear, 0], "staff grip");
    assertTriple(
      site("flag", "hoist").at,
      [0.5 * flag.staffDiameter, flag.staffLength - 0.5 * flag.width, -0.5 * flag.thickness],
      "hoist",
    );
  });
});

test("exposes all four corners on a towel and grip and hoist on a flag", () => {
  assert.deepEqual(Object.keys(AutoMovieArchetypeCloth.part({ model: "towel" }).sites!).sort(), [
    "backLeftCorner",
    "backRightCorner",
    "frontLeftCorner",
    "frontRightCorner",
  ]);
  assert.deepEqual(Object.keys(AutoMovieArchetypeCloth.part({ model: "flag" }).sites!).sort(), ["grip", "hoist"]);

  const cloth = {
    width: 0.6, length: 1.2, thickness: 0.002, arealMass: 0.25,
    sheet: { fabric: { bending: 0.00003, shear: 36 }, source: "woven cotton fixture" },
  };
  const loose = AutoMovieArchetypeCloth.part({ ...cloth, model: "towel", color: "#386781" });
  const raised = AutoMovieArchetypeCloth.part({
    ...cloth, model: "flag", staffLength: 1.8, staffDiameter: 0.03, staffMass: 0.55,
    colors: { cloth: "#c83537", staff: "#704228" },
  });
  readObjects({ loose, raised }, ({ site, sites, weigh, compiler }) => {
    assert.deepEqual([...sites("loose")].sort(), [
      "backLeftCorner", "backRightCorner", "frontLeftCorner", "frontRightCorner",
    ]);
    assert.deepEqual([...sites("raised")].sort(), ["grip", "hoist"]);
    assertNear(weigh("loose").mass, 0.18, "towel");
    assertNear(weigh("raised").mass, 0.73, "panel and staff");
    assertTriple(site("loose", "frontLeftCorner").at, [0.3, 0.001, 0.6], "front left");
    assertTriple(site("loose", "backRightCorner").at, [-0.3, 0.001, -0.6], "back right");
    assertTriple(site("raised", "grip").at, [0, 0.6, 0], "clear grip");
    assertTriple(site("raised", "hoist").at, [0.015, 1.5, -0.001], "panel on staff");
    for (const [id, member, color] of [
      ["loose", "body", "#386781"], ["raised", "staff", "#704228"], ["raised", "panel", "#c83537"],
    ] as const) {
      const scene = requireArchetypeFixture(compiler.parts.appearance(id));
      const pieces = scene.parts.filter((part) => part.id.includes(member));
      assert.ok(pieces.length > 0, member);
      for (const piece of pieces)
        assert.equal(scene.materials.find((m) => m.id === piece.material)?.baseColor.hex, color, member);
    }
  });
  for (const [part, member, pins] of [[loose, "body", 0], [raised, "panel", 5]] as const) {
    const entries = Object.entries(partYields(part));
    assert.equal(entries.length, 1);
    for (const [name, value] of entries) {
      assert.ok(name.includes(member));
      assert.equal(value.type, "sheet");
      assert.deepEqual(value.fabric, cloth.sheet.fabric);
      assert.equal(value.source, cloth.sheet.source);
      assert.equal(value.along, "z");
      assert.equal(new Set(value.held).size, pins);
    }
  }
  assert.deepEqual(Object.keys(partYields(AutoMovieArchetypeCloth.part({ model: "flag" }))), []);
});
