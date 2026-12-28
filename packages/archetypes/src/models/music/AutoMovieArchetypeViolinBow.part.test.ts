import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertMatterMass } from "../../internal/test/parts/assertMatterMass";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeViolinBow as Bow } from "./AutoMovieArchetypeViolinBow";

test("lays the violin bow part on its hair at the sizes of the catalogue", () =>
  assertObjectPart(Bow.part(), { kg: 0.061, size: [0.745, 0.023, 0.013], tolerance: 1e-4 }));

test("weighs a violin bow part of stated sizes by its matter", () =>
  assertMatterMass(Bow.part({ length: 0.745 }), 0.061));

test("keeps the frog of the violin bow part behind its hair in a longer bow", () =>
  readObjects({ bow: Bow.part(), long: Bow.part({ length: 0.8 }) }, ({ site }) => {
    for (const [id, length] of [["bow", 0.745], ["long", 0.8]] as const) {
      const [frog, tip] = [site(id, "hairFrog"), site(id, "hairTip")];
      assertTriple(frog.at, [length - 0.649, 0, 0], `${id} hair at the frog`);
      assertTriple(tip.at, [length, 0, 0], `${id} hair at the head`);
      assertTriple(frog.out, [0, -1, 0], `${id} faces the string`);
      // The fingers hold 42 mm of the stick before the frog, a radius under its top.
      assertTriple(site(id, "grip").at, [length - 0.649 + 0.021, 0.019, 0], `${id} grip`);
    }
  }));
