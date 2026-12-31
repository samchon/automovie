import assert from "node:assert/strict";
import { test } from "vitest";
import { AutoMovieCompiler } from "@automovie/compiler";
import { readPartProducts } from "../../internal/test/part-changes/readPartProducts";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageMatchlock } from "./AutoMovieArchetypeStageMatchlock";

test("lays the matchlock at the length and width of DIA 53.220", () =>
  // Its comb lies 2 cm over the barrel's line, and the stock is 142 mm deep.
  assertObjectPart(AutoMovieArchetypeStageMatchlock.part(), { kg: 4.5, size: [0.071, undefined, 1.14], foot: 0.02 - 0.142 }));

test("gives the matchlock every place and control of its create", () => {
  const part = AutoMovieArchetypeStageMatchlock.part();
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "butt", "cock", "foreEnd", "grip", "match", "mouth", "pan", "serpentine", "slingFront",
    "slingRear", "trigger", "triggerFace",
  ]);
  assert.deepEqual(Object.keys(part.controls!).sort(), ["cock", "trigger"]);
});

test("lowers the match's burning end to the pan and draws it back", () =>
  readObjects({ gun: AutoMovieArchetypeStageMatchlock.part() }, ({ site }) => {
    const breech: number = 1.14 - 0.811;
    assertTriple(site("gun", "pan").at, [-0.02, 0.009, breech + 0.02], "pan");
    assertTriple(site("gun", "match").at, [-0.022, 0.012, breech + 0.02], "lowered");
    // The serpentine turns 40 degrees about its pivot 4 cm behind the breech.
    const [sine, cosine] = [Math.sin((40 * Math.PI) / 180), Math.cos((40 * Math.PI) / 180)];
    assertTriple(
      site("gun", "match", { cock: 40 }).at,
      [-0.022, 0.012 * cosine + 0.06 * sine, breech - 0.04 + 0.06 * cosine - 0.012 * sine],
      "raised",
    );
    assertTriple(site("gun", "pan", { cock: 40 }).at, [-0.02, 0.009, breech + 0.02], "pan stays");
    assertTriple(site("gun", "trigger", { trigger: 0.006 }).at, [0, -0.045, 0.334], "pulled");
  }));

test("weighs a changed matchlock by its matter and a stated one as stated", () => {
  const pan = (height: number) => ({ lock: { pan: { width: 0.02, height, depth: 0.03 } } });
  readObjects(
    {
      stated: AutoMovieArchetypeStageMatchlock.part({ length: 1.2, kg: 5 }),
      own: AutoMovieArchetypeStageMatchlock.part(pan(0.008)),
      deeper: AutoMovieArchetypeStageMatchlock.part(pan(0.01)),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 5) <= 1e-9);
      const more: number = MATTER_DENSITIES.steel * 0.02 * 0.03 * 0.002;
      assert.ok(Math.abs(weigh("deeper").mass - weigh("own").mass - more) <= 1e-9);
    },
  );
});

test("fastens only the measured tail of a match to the moving jaw", () => {
  const matter = { stretch: null, bend: 0.005, twist: 0.002, damping: 0.8, source: "cord fixture" };
  const lock = { matter, tail: 0.082, sag: 0.03, serpentine: 0.08, behind: 0.05, side: 0.026 };
  const compiler = new AutoMovieCompiler();
  try {
    for (const rigid of [AutoMovieArchetypeStageMatchlock.create({}), AutoMovieArchetypeStageMatchlock.part()]) {
      const result = readPartProducts(compiler, rigid);
      assert.deepEqual(result.errors, []);
      assert.deepEqual(result.yields, {});
    }
    for (const gun of [AutoMovieArchetypeStageMatchlock.create({ lock }), AutoMovieArchetypeStageMatchlock.part({ lock, kg: 4.5 })]) {
      const result = readPartProducts(compiler, gun);
      assert.deepEqual(result.errors, []);
      assert.ok(result.yields);
      const cords = Object.values(result.yields);
      assert.equal(cords.length, 1);
      const cord = cords[0]!;
      assert.equal(cord.type, "cord");
      assert.deepEqual(cord.matter, matter);
      assert.equal(cord.held.length, 1);
      const jaw = result.sites?.find(({ id }) => id === "jaw")?.frame.translation;
      assert.ok(jaw);
      assertTriple([jaw.x, jaw.y, jaw.z], [-0.026, 0.04, 0.279], "jaw");
    }
  } finally {
    compiler.close();
  }
  readObjects({ gun: AutoMovieArchetypeStageMatchlock.part({ lock }) }, ({ site }) => {
    const angle = Math.PI / 6;
    assertTriple(site("gun", "jaw", { cock: 30 }).at,
      [-0.026, 0.04 * Math.cos(angle), 0.279 - 0.04 * Math.sin(angle)], "jaw follows the cock");
  });
});
