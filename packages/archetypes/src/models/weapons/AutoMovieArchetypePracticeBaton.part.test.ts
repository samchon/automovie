import assert from "node:assert/strict";
import { test } from "vitest";

import { MATTER_DENSITIES } from "../../internal/object-parts/MATTER_DENSITIES";
import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePracticeBaton } from "./AutoMovieArchetypePracticeBaton";

const INCH = 0.0254;
const RADIUS: number = 0.625 * INCH;

// The Monadnock batons are 24 and 26 inches long and 1.25 inches thick.
test.each([
  ["MP24", AutoMovieArchetypePracticeBaton.part(), 0.45, 24],
  ["MP26", AutoMovieArchetypePracticeBaton.part({ model: "mp26" }), MATTER_DENSITIES.plastic * Math.PI * RADIUS * RADIUS * 26 * INCH, 26],
] as const)("stands the baton %s on its butt at its maker's size", (_, part, kg, inches) => {
  assertObjectPart(part, { kg, size: [2 * RADIUS, inches * INCH, 2 * RADIUS] });
  assert.deepEqual(Object.keys(part.sites!).sort(), ["face", "grip"]);
  assert.deepEqual(Object.keys(part.controls ?? {}), []);
});

test("holds a baton near its butt and strikes with its front below the tip", () =>
  readObjects(
    { baton: AutoMovieArchetypePracticeBaton.part(), choked: AutoMovieArchetypePracticeBaton.part({ hold: 0.2, sweet: 0.1, kg: 0.5 }) },
    ({ site, weigh }) => {
      const grip = site("baton", "grip");
      assertTriple(grip.at, [0, 0.08, 0], "grip");
      assertTriple(grip.out, [0, 0, -1], "palm");
      assertTriple(grip.along, [0, 1, 0], "thumb toward the tip");
      const face = site("baton", "face");
      assertTriple(face.at, [0, 24 * INCH - 0.14, RADIUS], "face");
      assertTriple(face.out, [0, 0, 1], "the way of the blow");
      assertTriple(site("choked", "grip").at, [0, 0.2, 0], "stated hold");
      assertTriple(site("choked", "face").at, [0, 24 * INCH - 0.1, RADIUS], "stated sweet spot");
      assert.ok(Math.abs(weigh("choked").mass - 0.5) <= 1e-9);
    },
  ));
