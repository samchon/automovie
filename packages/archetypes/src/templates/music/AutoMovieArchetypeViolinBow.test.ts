import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeViolinBow } from "./AutoMovieArchetypeViolinBow";

test("lays the violin bow part on its hair at the sizes of the catalogue", () =>
  assertObjectPart(AutoMovieArchetypeViolinBow.part(), { kg: 0.061, size: [0.745, 0.023, 0.013], tolerance: 1e-4 }));

test("weighs a violin bow part of stated sizes by its matter", () =>
  assertMatterMass(AutoMovieArchetypeViolinBow.part({ length: 0.745 }), 0.061));

test("keeps the frog of the violin bow part behind its hair in a longer bow", () =>
  readObjects({ bow: AutoMovieArchetypeViolinBow.part(), long: AutoMovieArchetypeViolinBow.part({ length: 0.8 }) }, ({ site }) => {
    for (const [id, length] of [["bow", 0.745], ["long", 0.8]] as const) {
      const [frog, tip] = [site(id, "hairFrog"), site(id, "hairTip")];
      assertTriple(frog.at, [length - 0.649, 0, 0], `${id} hair at the frog`);
      assertTriple(tip.at, [length, 0, 0], `${id} hair at the head`);
      assertTriple(frog.out, [0, -1, 0], `${id} faces the string`);
      // The fingers hold 42 mm of the stick before the frog, a radius under its top.
      assertTriple(site(id, "grip").at, [length - 0.649 + 0.021, 0.019, 0], `${id} grip`);
    }
  }));

test("the bow keeps both stated lengths in the frog contact before compilation", () => {
  const bow = AutoMovieArchetypeViolinBow.part({
    length: 0.8, hair: 0.64, grip: 0.06, head: 0.028, radius: 0.004,
    frogWidth: 0.05, frogDepth: 0.012, tipWidth: 0.01, ribbonThickness: 0.001,
    ribbonWidth: 0.01, kg: 0.068,
  });
  const carrier = bow.uses[bow.sites!.hairFrog!.use]!.part;
  assert.ok(carrier.type === "frame");
  assert.deepEqual(carrier.sites!.hairFrog!.frame.xyz[0], { operator: "-", left: 0.8, right: 0.64 });
  readObjects({ bow }, ({ site, weigh }) => {
    assert.ok(Math.abs(weigh("bow").mass - 0.068) <= 1e-9);
    assertTriple(site("bow", "hairFrog").at, [0.16, 0, 0], "hair starts at frog");
    assertTriple(site("bow", "grip").at, [0.19, 0.024, 0], "grip centre");
    assertTriple(site("bow", "hairTip").at, [0.8, 0, 0], "hair ends at head");
  });
});

test("exposes stickSag free bend and channel when give is specified", () => {
  const bow = AutoMovieArchetypeViolinBow.part({ give: 0.012 });
  assert.ok("stickSag" in (bow.controls ?? {}));
  assert.equal(bow.bends?.length, 1);
  assert.equal(bow.rig?.channels?.[0]?.id, "stickSag");
  assert.equal(bow.rig?.channels?.[0]?.range?.most, 0.012);
});
