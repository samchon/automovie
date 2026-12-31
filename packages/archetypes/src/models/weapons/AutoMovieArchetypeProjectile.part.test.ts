import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { buildPart } from "../../internal/test/archetypes/buildPart";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeProjectile } from "./AutoMovieArchetypeProjectile";

const INCH: number = 0.0254;
const POUND: number = 0.45359237;
const FLETCHING = { length: 0.05, height: 0.012, place: 0.03, mass: 0.001 } as const;

// Aston and Spencer's arrows, NMM 11461 and Met 33754, Roberts's shot and the M67.
test.each([
  ["westminster arrow", AutoMovieArchetypeProjectile.part(), 0.05, 0.7845],
  ["Mary Rose arrow", AutoMovieArchetypeProjectile.part({ model: "az472" }), 0.0625, 0.7845],
  ["bolt nmm11461", AutoMovieArchetypeProjectile.part({ kind: "bolt" }), 0.068, 0.36],
  ["bolt met33754", AutoMovieArchetypeProjectile.part({ kind: "bolt", model: "met33754" }), 0.074, 0.437],
  [
    "headed arrow",
    AutoMovieArchetypeProjectile.part({ length: 0.76, diameter: 0.008, head: 0.025, headWidth: 0.01, fletching: FLETCHING, kg: 0.026 }),
    0.026,
    0.76,
  ],
  ["musket ball", AutoMovieArchetypeProjectile.part({ kind: "ball" }), 0.0324, 0.0176],
  ["six-pounder's shot", AutoMovieArchetypeProjectile.part({ kind: "roundShot" }), 6.1 * POUND, 3.58 * INCH],
  ["twelve-pounder's shot", AutoMovieArchetypeProjectile.part({ kind: "roundShot", model: "twelvePounder" }), 12.3 * POUND, 4.52 * INCH],
  ["grenade", AutoMovieArchetypeProjectile.part({ kind: "grenade" }), (14 / 16) * POUND, 3.53 * INCH],
  ["cartridge", AutoMovieArchetypeProjectile.part({ kind: "cartridge" }), (1.32 / 16) * POUND, 2.6 * INCH],
  // Granite of specific gravity 2.66 in the middle of the band of half a kilogram to one.
  ["stone", AutoMovieArchetypeProjectile.part({ kind: "stone" }), 0.75, Math.cbrt((6 * 0.75) / (Math.PI * 2660))],
] as const)("stands the projectile %s at its record's height and mass", (_, part, kg, height) =>
  assertObjectPart(part, { kg, size: [undefined, height, undefined] }),
);

test("keeps the shaft and reports an invalid count when fletching is specified", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const count of [0, -1, 2.5, 0x1_0000_0000]) {
      const result = buildPart(compiler, AutoMovieArchetypeProjectile.part({
        length: 0.8,
        fletching: { ...FLETCHING, count },
      }));
      assert.deepEqual(result.told, [["count", count]]);
      assert.deepEqual(result.sites, ["nock", "nockGrip", "shaftGrip", "tip"]);
      assert.ok(result.parts.every((id) => !id.includes("vane")));
      assertRoundMass(result.mass, 750 * Math.PI * 0.0055 * 0.0055 * 0.8);
    }
  } finally {
    compiler.close();
  }
});

test("gives each kind of projectile every place of its create", () => {
  const shaft = ["nock", "nockGrip", "shaftGrip", "tip"] as const;
  for (const [kind, sites] of [
    ["ball", ["body"]],
    ["arrow", shaft],
    ["bolt", shaft],
    ["roundShot", ["body"]],
    ["grenade", ["body"]],
    ["cartridge", ["end", "grip"]],
    ["stone", ["body"]],
  ] as const)
    assert.deepEqual(Object.keys(AutoMovieArchetypeProjectile.part({ kind }).sites!).sort(), sites, kind);
});

test("takes a projectile where the hand and the string meet it", () =>
  readObjects(
    { arrow: AutoMovieArchetypeProjectile.part(), shot: AutoMovieArchetypeProjectile.part({ kind: "roundShot" }), bolt: AutoMovieArchetypeProjectile.part({ kind: "bolt" }) },
    ({ site }) => {
      assertTriple(site("arrow", "nock").out, [0, -1, 0], "nock");
      assertTriple(site("arrow", "nockGrip").at, [0, 0.03, 0], "fingers");
      assertTriple(site("arrow", "tip").at, [0, 0.7845, 0], "tip");
      assertTriple(site("arrow", "shaftGrip").at, [0, 0.39225, 0], "shaft");
      // Behind a head of 77 mm.
      assertTriple(site("bolt", "shaftGrip").at, [0, 0.1415, 0], "shaft of the bolt");
      const body = site("shot", "body");
      assertTriple(body.at, [0, 1.79 * INCH, 0], "middle of the shot");
      assertTriple(body.out, [-1, 0, 0], "palm");
    },
  ));

test("weighs a changed projectile by its matter", () =>
  readObjects(
    {
      bare: AutoMovieArchetypeProjectile.part({ length: 0.8 }),
      longer: AutoMovieArchetypeProjectile.part({ length: 0.9 }),
      fletched: AutoMovieArchetypeProjectile.part({ length: 0.8, fletching: FLETCHING }),
      headed: AutoMovieArchetypeProjectile.part({ length: 0.825, head: 0.025, headWidth: 0.01, headKg: 0.007 }),
      steel: AutoMovieArchetypeProjectile.part({ length: 0.825, head: 0.025, headWidth: 0.01 }),
      ironShot: AutoMovieArchetypeProjectile.part({ kind: "roundShot", diameter: 0.05 }),
      stoneShot: AutoMovieArchetypeProjectile.part({ kind: "roundShot", diameter: 0.05, matter: "stone" }),
      pebble: AutoMovieArchetypeProjectile.part({ kind: "stone", diameter: 0.05, gravity: 2.4 }),
      stated: AutoMovieArchetypeProjectile.part({ kind: "stone", diameter: 0.05, kg: 0.2 }),
    },
    ({ weigh, extent }) => {
      const { mass } = weigh("bare");
      assertRoundMass(mass, 750 * Math.PI * 0.0055 * 0.0055 * 0.8);
      assert.ok(Math.abs(weigh("longer").mass - (9 / 8) * mass) <= 1e-9);
      assert.ok(Math.abs(weigh("fletched").mass - mass - 0.001) <= 1e-9);
      // The first feather stands toward +Z, and the shaft is 5.5 mm thick on every side.
      assert.ok(Math.abs(extent("fletched").max.z - 0.0175) <= 1e-6);
      assert.ok(Math.abs(weigh("headed").mass - mass - 0.007) <= 1e-9);
      // A four-sided point of steel, 25 mm long and 1 cm from corner to corner.
      assertRoundMass(weigh("steel").mass - mass, 7850 * (2 / 3) * 0.005 * 0.005 * 0.025);
      // Balls of one size weigh as cast iron of 7300 kg/m3, granite of 2700 and a lighter rock.
      const iron: number = weigh("ironShot").mass;
      assert.ok(Math.abs(iron - 7300 * (Math.PI / 6) * 0.000125) <= 0.03 * iron);
      assert.ok(Math.abs(weigh("stoneShot").mass - (2700 / 7300) * iron) <= 1e-9);
      assert.ok(Math.abs(weigh("pebble").mass - (2400 / 7300) * iron) <= 1e-9);
      assert.ok(Math.abs(weigh("stated").mass - 0.2) <= 1e-9);
    },
  ));
