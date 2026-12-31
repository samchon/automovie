import assert from "node:assert/strict";
import { test } from "vitest";

import { assertTriple } from "../../internal/test/archetypes/assertTriple";
import { assertObjectPart } from "../../internal/test/parts/assertObjectPart";
import { readObjects } from "../../internal/test/parts/readObjects";
import { AutoMovieArchetypePhone } from "./AutoMovieArchetypePhone";

/** The key's stroke, 8 % of the 7.8 mm that both phones measure, metres. */
const STROKE: number = 0.000624;

// Apple's specifications 121029 and 121030, metres and kilograms. The width leaves out the key,
// and the drawn marks stand at most 0.1 mm over the glass.
test.each([
  ["iphone16", 0.0716, 0.1476, 0.17],
  ["iphone16Plus", 0.0778, 0.1609, 0.199],
] as const)("stands the phone %s at its maker's size and mass", (model, width, height, kg) =>
  assertObjectPart(AutoMovieArchetypePhone.part({ model }), {
    kg,
    size: [width + STROKE, height, 0.0078],
    tolerance: 2e-4,
  }),
);

test("presses the phone's wake key flush with its edge", () =>
  readObjects({ phone: AutoMovieArchetypePhone.part() }, ({ site }) => {
    const y: number = 0.68 * 0.1476;
    const { at, out } = site("phone", "sideButtonPush");
    assertTriple(at, [0.0358 + STROKE, y, 0], "key at rest");
    assertTriple(out, [1, 0, 0], "a finger pushes toward the case");
    assertTriple(
      site("phone", "sideButtonPush", { sideButton: STROKE }).at,
      [0.0358, y, 0],
      "key pressed",
    );
    assertTriple(
      site("phone", "topEdge", { sideButton: STROKE }).at,
      [0, 0.1476, 0],
      "the case stays",
    );
  }));

test("turns a phone's front, lens and microphone their own ways", () =>
  readObjects({ phone: AutoMovieArchetypePhone.part() }, ({ site }) => {
    for (const [name, at, out, along] of [
      ["face", [0, 0.0738, 0.0039], [0, 0, 1], [1, 0, 0]],
      ["lens", [0, 0.13284, -0.0039], [0, 0, -1], [-1, 0, 0]],
      ["microphone", [0, 0, 0.0039], [0, -Math.SQRT1_2, Math.SQRT1_2], [1, 0, 0]],
      ["grip", [0, 0.05904, 0], [0, 0, -1], [0, 1, 0]],
      ["pinch", [0, 0.02, 0], [0, 0, -1], [1, 0, 0]],
    ] as const) {
      const read = site("phone", name);
      assertTriple(read.at, at, `${name} place`);
      assertTriple(read.out, out, `${name} way`);
      assertTriple(read.along, along, `${name} axis`);
    }
  }));

test("weighs an author's own phone by glass and housing", () =>
  readObjects(
    { phone: AutoMovieArchetypePhone.part({ width: 0.068, height: 0.15, thickness: 0.01 }) },
    ({ weigh }) => {
      // Two plates of 1 mm glass round 8 mm of housing at 1900 kg/m3, and the aluminium key.
      const area: number = 0.068 * 0.15;
      const key: number = 2712 * 0.0008 * 0.0105 * 0.0035;
      const { mass } = weigh("phone");
      const expected: number = area * (0.002 * 2600 + 0.008 * 1900) + key;
      assert.ok(Math.abs(mass - expected) <= 1e-9, `${mass} kg for ${expected}`);
    },
  ));

test("accepts specimen sizing with build overrides and enforces positive limits", () => {
  const specimen = AutoMovieArchetypePhone.part({
    sizes: "specimen",
    width: 0.068,
    height: 0.15,
    thickness: 0.0095,
    mass: 0,
    build: {
      ...AutoMovieArchetypePhone.BUILD,
      sideButton: { ...AutoMovieArchetypePhone.BUILD.sideButton, at: 0.6 },
    },
  });
  const drawn = specimen.uses.drawn;
  assert.equal(drawn?.draw?.limits?.mass?.source, "The specimen has a mass.");
  assert.equal(drawn?.bindings?.mass, 0);
});
