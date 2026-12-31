import { AutoMovieCompiler } from "@automovie/compiler";
import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { requireArchetypeFixture } from "../../../internal/test/archetypes/requireArchetypeFixture";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypePart } from "../../core/AutoMovieArchetypePart";
import { AutoMovieArchetypeHammer } from "./AutoMovieArchetypeHammer";

test.each([
  ["claw", {}, 0.675],
  ["ball", { headMass: 0.45, kg: 0.7 }, 0.7],
  ["plain", { headMass: 0.45, kg: 0.7 }, 0.7],
] as const)("stands a hammer with a %s peen on its butt", (peen, params, kg) =>
  assertObjectPart(AutoMovieArchetypeHammer.part({ peen, ...params }), { kg, size: [0.035, 0.3302, 0.11] }),
);

test("carries the measured head on a longer handle and strikes toward +Z", () =>
  readObjects({ hammer: AutoMovieArchetypeHammer.part({ length: 0.4 }) }, ({ site, weigh }) => {
    assertRoundMass(
      weigh("hammer").mass - 0.448,
      800 * Math.PI * 0.0175 * 0.0175 * (0.4 - 0.03),
    );
    assertTriple(site("hammer", "face").at, [0, 0.385, 0.055], "face");
    assertTriple(site("hammer", "face").out, [0, 0, 1], "the way it strikes");
    assertTriple(site("hammer", "grip").at, [0, 0.06, 0], "the hold at the butt");
  }));

test("the two claw arms bow from the full head into a widening slot", () => {
  const compiler = new AutoMovieCompiler();
  try {
    for (const clawDrop of [0.012, 0.02]) {
      const part = AutoMovieArchetypeHammer.part({
        peen: "claw", headSpan: 0.12, headWidth: 0.03, headHeight: 0.03,
        length: 0.4, peenLength: 0.04, clawGap: 0.01, clawThickness: 0.004, clawDrop,
      });
      const model = requireArchetypeFixture(compiler.model.compile(AutoMovieArchetypePart.model("hammer", AutoMovieArchetypePart.use(part, { detail: "high" }))));
      const reader = requireArchetypeFixture(compiler.model.prepare(model, { tables: ["mesh"], sites: [] }));
      const arms = model.model.parts.filter(({ id }) => /clawLeft|clawRight/.test(id));
      assert.equal(arms.length, 2);
      for (const { id } of arms) {
        const { mesh } = requireArchetypeFixture(reader.read({ type: "mesh", part: id, state: {} }));
        const side = id.includes("clawLeft") ? 1 : -1;
        for (const share of [0, 0.25, 0.5, 0.75, 1]) {
          const across: number[] = [];
          const heights: number[] = [];
          for (let i = 0; i < mesh.positions.length; i += 3)
            if (Math.abs(mesh.positions[i + 2]! + 0.02 + share * 0.04) < 1e-7) {
              across.push(side * mesh.positions[i]!);
              heights.push(mesh.positions[i + 1]!);
            }
          assert.ok(heights.length > 0, `${id} station ${share}`);
          assertTriple(
            [Math.min(...across), Math.max(...across), (Math.min(...heights) + Math.max(...heights)) / 2],
            [share * 0.005, 0.015, 0.385 - clawDrop * share ** 2],
            `${id} opening and drop`,
          );
          assert.ok(Math.abs(Math.max(...heights) - Math.min(...heights) - (0.03 - 0.026 * share)) < 1e-6);
        }
      }
    }
  } finally {
    compiler.close();
  }
});

test("weighs a plain head by its steel", () =>
  readObjects(
    { hammer: AutoMovieArchetypeHammer.part({ peen: "plain", headHeight: 0.04, headWidth: 0.04, headSpan: 0.12 }) },
    ({ weigh }) => {
      const head: number = 7850 * 0.04 * 0.04 * 0.12;
      const { mass, centre } = weigh("hammer");
      assertRoundMass(mass - head, 800 * Math.PI * 0.0175 * 0.0175 * (0.3302 - 0.04));
      assert.ok(Math.abs(centre[2]) <= 1e-9, `balanced at ${centre[2]}`);
    },
  ));
