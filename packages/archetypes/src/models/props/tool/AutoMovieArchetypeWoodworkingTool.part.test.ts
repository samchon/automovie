import { test } from "vitest";

import { assertTriple } from "../../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../../internal/test/parts/readObjects";
import { AutoMovieArchetypeWoodworkingTool } from "./AutoMovieArchetypeWoodworkingTool";

test.each([
  ["sandingBlock", 0.16, [0.06, 0.036, 0.14]],
  ["measuringTape", 0.25, [0.036, 0.076, 0.0758]],
  ["chisel", 0.28, [0.034, 0.265, 0.034]],
] as const)("stands a %s at its size and mass", (kind, kg, size) =>
  assertObjectPart(AutoMovieArchetypeWoodworkingTool.part({ kind }), { kg, size }),
);

test("draws the tape whole out of its case by the hook", () =>
  readObjects(
    { tape: AutoMovieArchetypeWoodworkingTool.part({ kind: "measuringTape", leaves: 5, travel: 0.25 }) },
    ({ site, port }) => {
      for (const bladeExtension of [0, 0.1, 0.25]) {
        const at = (name: string) => port("tape", name, { bladeExtension }).at[2];
        assertTriple(
          site("tape", "hookTip", { bladeExtension }).at,
          [0, 0, 0.075 + bladeExtension],
          "hook",
        );
        // Each leaf of 6 cm goes a fifth further than the one before it, so none leaves a gap.
        for (const leaf of [0, 1, 2, 3])
          assertTriple(
            [at(`joint:leaf${leaf}`), 0, 0],
            [0.075 + ((leaf + 1) / 5) * bladeExtension, 0, 0],
            `leaf ${leaf}`,
          );
        assertTriple(site("tape", "caseGrip", { bladeExtension }).at, [0.018, 0.035, 0.0375], "case");
      }
      assertTriple(site("tape", "bladeLockPush", { bladeLock: 0.003 }).at, [0, 0.073, 0.054], "lock");
    },
  ));

test("cuts with a chisel at the flat side of its blade", () =>
  readObjects({ chisel: AutoMovieArchetypeWoodworkingTool.part({ kind: "chisel", bladeLength: 0.12 }) }, ({ site }) => {
    // The bevel leaves a twenty-fifth of the blade's 5 mm on the side toward -Z.
    assertTriple(site("chisel", "bladeEdge").at, [0, 0.285, -0.0024], "edge");
    assertTriple(site("chisel", "strikeButt").at, [0, 0, 0], "butt");
    assertTriple(site("chisel", "strikeButt").out, [0, -1, 0], "struck from below");
  }));
