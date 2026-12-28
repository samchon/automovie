import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypeSideDrum as Drum } from "./AutoMovieArchetypeSideDrum";

// The hoops are 1.05 of 355.6 mm wide and stand 0.02 of 304.8 mm out of both skins.
test("stands the side drum on its lower hoop", () =>
  assertObjectPart(Drum.part(), { kg: 6, size: [0.37338, 0.316992, 0.37338], tolerance: 1e-3 }));

test("weighs a side drum of stated sizes, rods and snares by its matter", () => {
  const { rods, snares } = Drum.BUILD;
  readObjects(
    {
      same: Drum.part({ depth: 12 * 0.0254 }),
      tenor: Drum.part({ build: { snares: null } }),
      roped: Drum.part({ build: { rods: null } }),
      more: Drum.part({ build: { rods: { ...rods!, count: 10 }, snares } }),
    },
    ({ weigh }) => {
      // The stated depth is the reference one, so the matter has to give the reference mass.
      const { mass } = weigh("same");
      assert.ok(Math.abs(mass - 6) <= 0.06, `${mass} kg`);
      // Twelve strands of 1.4224 mm across 320.04 mm, and a rod with its lug, all of steel.
      const strands: number = 12 * Math.PI * 0.0007112 ** 2 * 0.32004 * 7850;
      const rod: number =
        (Math.PI * 0.0024892 ** 2 * 0.92 * 0.3048 + 0.012446 * 0.0762 * 0.014224) * 7850;
      for (const [name, change] of [
        ["tenor", -strands],
        ["roped", -8 * rod],
        ["more", 2 * rod],
      ] as const) {
        const shift: number = weigh(name).mass - mass;
        assert.ok(Math.abs(shift - change) <= 0.03 * Math.abs(change), `${name}: ${shift} kg`);
      }
    },
  );
});

test("puts the head and the sling of the side drum where its size has them", () =>
  readObjects({ drum: Drum.part(), low: Drum.part({ depth: 0.2 }) }, ({ site }) => {
    assertTriple(site("drum", "head").at, [0, 0.310896, 0], "head");
    assertTriple(site("drum", "head").out, [0, 1, 0], "it faces up");
    assertTriple(site("drum", "sling").at, [0.1778, 0.280416, 0], "sling under the upper hoop");
    assertTriple(site("low", "head").at, [0, 0.204, 0], "head of a lower drum");
    assertTriple(site("low", "sling").at, [0.1778, 0.184, 0], "sling of a lower drum");
  }));
