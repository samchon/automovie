import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWoodStock as WoodStock } from "./AutoMovieArchetypeWoodStock";

test("lays a board and stands the sawhorse that carries it", () => {
  assertObjectPart(WoodStock.part(), { kg: 1.7, size: [1.2, 0.02, 0.14] });
  assertObjectPart(WoodStock.part({ kind: "sawhorse" }), { kg: 5, size: [0.8, 0.62, undefined] });
});

test("measures the cut and the hold from the end of the same board", () =>
  readObjects(
    {
      whole: WoodStock.part({ length: 1 }),
      marked: WoodStock.part({ length: 1, cut: 0.35, hold: 0.55 }),
      short: WoodStock.part({ length: 1, cut: 0.35, hold: 0.1 }),
    },
    ({ site, weigh, extent }) => {
      const kg: number = 800 * 1 * 0.14 * 0.02;
      for (const id of ["whole", "marked"]) {
        const { mass, centre } = weigh(id);
        assert.ok(Math.abs(mass - kg) <= 1e-9, `${id}: ${mass} kg`);
        assertTriple(centre, [0, 0.01, 0], `${id}'s middle`);
      }
      assert.deepEqual(extent("marked"), extent("whole"));
      assertTriple(site("marked", "measureEnd").at, [0.5, 0.01, 0], "zero of the tape");
      // A tape's hook goes over the end across the board.
      assertTriple(site("marked", "measureEnd").out, [1, 0, 0], "out of the end");
      assertTriple(site("marked", "measureEnd").along, [0, 0, 1], "across the end");
      assertTriple(site("marked", "farEnd").along, [0, 0, 1], "across the far end");
      assertTriple(site("marked", "cutLine").at, [0.15, 0.02, 0], "cut");
      assertTriple(site("marked", "grip").at, [-0.05, 0.02, 0], "hold on the kept side");
      assertTriple(site("short", "grip").at, [0.4, 0.02, 0], "hold on the offcut");
      assertTriple(site("marked", "top").at, [-0.175, 0.02, 0], "what stays");
      assertTriple(site("whole", "top").at, [0, 0.02, 0], "the whole top");
    },
  ));
