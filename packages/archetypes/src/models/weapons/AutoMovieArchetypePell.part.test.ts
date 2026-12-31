import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePell } from "./AutoMovieArchetypePell";

test.each([
  ["on its stand", AutoMovieArchetypePell.part(), [0.9, 1.83, 0.9], 0],
  ["let into the ground", AutoMovieArchetypePell.part({ footing: "ground" }), [0.2, 2.43, 0.2], -0.6],
] as const)("stands the pell %s at the reference size and mass", (_, part, size, foot) => {
  assertObjectPart(part, { kg: 43, size, foot });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["target", "top"]);
  assert.deepEqual(Object.keys(part.controls ?? {}), []);
});

test("turns a pell's struck side to the front over its whole height", () =>
  readObjects({ pell: AutoMovieArchetypePell.part({ height: 1.6, diameter: 0.18, kg: 35 }) }, ({ site, weigh }) => {
    assertTriple(site("pell", "target").at, [0, 0.8, 0.09], "target");
    assertTriple(site("pell", "target").out, [0, 0, 1], "toward the striker");
    assertTriple(site("pell", "top").at, [0, 1.6, 0], "top");
    assert.ok(Math.abs(weigh("pell").mass - 35) <= 1e-9);
  }));

test("weighs a changed pell by its matter, with each brace from its foot to the post", () =>
  readObjects({ pell: AutoMovieArchetypePell.part({ braceHeight: 0.6 }) }, ({ weigh }) => {
    // The post, then four feet of 9 by 4.5 cm and four braces 4.5 cm square between their ends.
    const post: number = Math.PI * 0.1 * 0.1 * 1.83;
    const feet: number = 4 * (0.45 - 0.1) * 0.09 * 0.045;
    const across: number = 0.45 - 0.045 - 0.1;
    const braces: number = 4 * 0.045 * 0.045 * Math.hypot(across, 0.6 - 0.045);
    const volume: number = post + feet + braces;
    const height: number =
      (post * 0.915 + feet * 0.0225 + braces * 0.5 * (0.6 + 0.045)) / volume;
    const { mass, centre } = weigh("pell");
    assert.ok(Math.abs(mass - MATTER_DENSITIES.wood * volume) <= 1e-6, `${mass} kg`);
    assertTriple(centre, [0, height, 0], "centre of mass");
  }));
