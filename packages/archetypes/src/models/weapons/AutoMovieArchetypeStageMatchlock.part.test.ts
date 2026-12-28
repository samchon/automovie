import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeStageMatchlock as Matchlock } from "./AutoMovieArchetypeStageMatchlock";

test("lays the matchlock at the length and width of DIA 53.220", () =>
  // Its comb lies 2 cm over the barrel's line, and the stock is 142 mm deep.
  assertObjectPart(Matchlock.part(), { kg: 4.5, size: [0.071, undefined, 1.14], foot: 0.02 - 0.142 }));

test("gives the matchlock every place and control of its create", () => {
  const part = Matchlock.part();
  assert.deepEqual(Object.keys(part.sites!).sort(), [
    "butt", "cock", "foreEnd", "grip", "match", "mouth", "pan", "serpentine", "slingFront",
    "slingRear", "trigger", "triggerFace",
  ]);
  assert.deepEqual(Object.keys(part.controls!).sort(), ["cock", "trigger"]);
});

test("lowers the match's burning end to the pan and draws it back", () =>
  readObjects({ gun: Matchlock.part() }, ({ site }) => {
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
      stated: Matchlock.part({ length: 1.2, kg: 5 }),
      own: Matchlock.part(pan(0.008)),
      deeper: Matchlock.part(pan(0.01)),
    },
    ({ weigh }) => {
      assert.ok(Math.abs(weigh("stated").mass - 5) <= 1e-9);
      const more: number = MATTER_DENSITIES.steel * 0.02 * 0.03 * 0.002;
      assert.ok(Math.abs(weigh("deeper").mass - weigh("own").mass - more) <= 1e-9);
    },
  );
});
