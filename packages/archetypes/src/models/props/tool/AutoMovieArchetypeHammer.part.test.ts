import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { assertRoundMass } from "../../../internal/test/parts/assertRoundMass";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeHammer as Hammer } from "./AutoMovieArchetypeHammer";

test.each([
  ["claw", {}, 0.675],
  ["ball", { headMass: 0.45, kg: 0.7 }, 0.7],
  ["plain", { headMass: 0.45, kg: 0.7 }, 0.7],
] as const)("stands a hammer with a %s peen on its butt", (peen, params, kg) =>
  assertObjectPart(Hammer.part({ peen, ...params }), { kg, size: [0.035, 0.3302, 0.11] }),
);

test("carries the measured head on a longer handle and strikes toward +Z", () =>
  readObjects({ hammer: Hammer.part({ length: 0.4 }) }, ({ site, weigh }) => {
    assertRoundMass(
      weigh("hammer").mass - 0.448,
      800 * Math.PI * 0.0175 * 0.0175 * (0.4 - 0.03),
    );
    assertTriple(site("hammer", "face").at, [0, 0.385, 0.055], "face");
    assertTriple(site("hammer", "face").out, [0, 0, 1], "the way it strikes");
    assertTriple(site("hammer", "grip").at, [0, 0.06, 0], "the hold at the butt");
  }));

test("weighs a plain head by its steel", () =>
  readObjects(
    { hammer: Hammer.part({ peen: "plain", headHeight: 0.04, headWidth: 0.04, headSpan: 0.12 }) },
    ({ weigh }) => {
      const head: number = 7850 * 0.04 * 0.04 * 0.12;
      const { mass, centre } = weigh("hammer");
      assertRoundMass(mass - head, 800 * Math.PI * 0.0175 * 0.0175 * (0.3302 - 0.04));
      assert.ok(Math.abs(centre[2]) <= 1e-9, `balanced at ${centre[2]}`);
    },
  ));
