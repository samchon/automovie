import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWoodStock } from "./AutoMovieArchetypeWoodStock";

test("lays a board and stands the sawhorse that carries it", () => {
  assertObjectPart(AutoMovieArchetypeWoodStock.part(), { kg: 1.7, size: [1.2, 0.02, 0.14] });
  assertObjectPart(AutoMovieArchetypeWoodStock.part({ kind: "sawhorse" }), { kg: 5, size: [0.8, 0.62, undefined] });
});

test("measures each rung along the leaning legs from the floor", () => {
  const horse = (rungDiameter: number) => AutoMovieArchetypeWoodStock.part({
    kind: "sawhorse", height: 0.63, beamDepth: 0.06, spread: 0.9, rungRise: 0.25, rungDiameter,
  });
  readObjects({ thin: horse(0.02), thick: horse(0.04) }, ({ weigh }) => {
    // Each 750 mm leg rises 600 mm. A third of the way up, the feet are 600 mm apart.
    const thin = weigh("thin");
    const thick = weigh("thick");
    const added = thick.mass - thin.mass;
    assertRoundMass(added, 2 * 800 * 0.6 * Math.PI * (0.02 ** 2 - 0.01 ** 2));
    const moment = thick.mass * thick.centre[1] - thin.mass * thin.centre[1];
    assert.ok(Math.abs(moment / added - 0.2) < 1e-9);
  });
});

test("measures the cut and the hold from the end of the same board", () =>
  readObjects(
    {
      whole: AutoMovieArchetypeWoodStock.part({ length: 1 }),
      marked: AutoMovieArchetypeWoodStock.part({ length: 1, cut: 0.35, hold: 0.55 }),
      short: AutoMovieArchetypeWoodStock.part({ length: 1, cut: 0.35, hold: 0.1 }),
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
